import os
import json
import sqlite3
import urllib.request
from http.server import HTTPServer, SimpleHTTPRequestHandler
import zipfile, zlib, struct
if not os.path.exists("vocab.db") and os.path.exists("vocab.zip"):
    with zipfile.ZipFile("vocab.zip", "r") as z:
        z.extractall()

from PIL import Image
if os.path.exists("logo.jpg") and not os.path.exists("logo.png"):
    Image.open("logo.jpg").resize((512, 512)).save("logo.png", "PNG")

def load_api_key():
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ.get("GEMINI_API_KEY")
    if os.path.exists(".env"):
        with open(".env", "r", encoding="utf-8") as f:
            for line in f:
                if line.strip().startswith("GEMINI_API_KEY="):
                    return line.strip().split("=", 1)[1].strip('"\'')
    return ""

API_KEY = load_api_key()

def lookup_local_db(word):
    if not os.path.exists("vocab.db"):
        return None
    try:
        conn = sqlite3.connect("vocab.db")
        cursor = conn.cursor()
        cursor.execute("SELECT definition, roots FROM words WHERE word = ?", (word.lower(),))
        row = cursor.fetchone()
        conn.close()
        if row:
            return {"definition": row[0], "roots": row[1]}
    except Exception:
        pass
    return None

class VocabHandler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path == "/api/search":
            content_length = int(self.headers['Content-Length'])
            post_data = json.loads(self.rfile.read(content_length))
            word = post_data.get("word", "").strip()
            prompt = post_data.get("prompt", "")

            # Pehle 3 lakh shabdon wale local database (vocab.db) mein check karein
            db_info = lookup_local_db(word)
            if db_info:
                prompt += f"\n\n[VERIFIED ETYMOLOGY DATABASE INFO for '{word}': Roots = {db_info['roots']} | English Definition = {db_info['definition']}. Use this verified root breakdown as your primary reference!]"

            host = "https://generativelanguage" + ".googleapis" + ".com"
            path = "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + API_KEY
            url = host + path

            req_body = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
            req = urllib.request.Request(url, data=req_body, headers={"Content-Type": "application/json"})
            
            try:
                with urllib.request.urlopen(req) as resp:
                    res_data = json.loads(resp.read().decode("utf-8"))
                    res_data["from_db"] = bool(db_info)
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    self.wfile.write(json.dumps(res_data).encode("utf-8"))
            except Exception as e:
                self.send_response(500)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps({"error": {"message": str(e)}}).encode("utf-8"))
        elif self.path == "/api/root_words":
            content_length = int(self.headers['Content-Length'])
            post_data = json.loads(self.rfile.read(content_length))
            root_text = post_data.get("root", "").strip().lower().replace("-", "")

            raw_root = post_data.get("root", "").strip().lower()
            is_prefix = raw_root.endswith("-")
            is_suffix = raw_root.startswith("-")
            root_text = raw_root.replace("-", "")
            cache_key = ("pre_" if is_prefix else "suf_" if is_suffix else "rt_") + root_text

            if not hasattr(self.server, "root_family_cache"):
                self.server.root_family_cache = {}

            if cache_key in self.server.root_family_cache:
                results = self.server.root_family_cache[cache_key]
            else:
                raw_items = []
                if os.path.exists("vocab.db") and len(root_text) >= 2:
                    try:
                        conn = sqlite3.connect("vocab.db")
                        cursor = conn.cursor()
                        if is_prefix:
                            cursor.execute(
                                "SELECT word, definition, roots FROM words WHERE word LIKE ? AND roots != '' AND length(word) BETWEEN 5 AND 16 AND word NOT LIKE '%ed' AND word NOT LIKE '%ing' AND word NOT LIKE '%s' ORDER BY length(word) ASC LIMIT 15",
                                (f"{root_text}%",)
                            )
                        elif is_suffix:
                            cursor.execute(
                                "SELECT word, definition, roots FROM words WHERE word LIKE ? AND roots != '' AND length(word) BETWEEN 5 AND 16 AND word NOT LIKE '%ed' AND word NOT LIKE '%ing' AND word NOT LIKE '%s' ORDER BY length(word) ASC LIMIT 15",
                                (f"%{root_text}",)
                            )
                        else:
                            cursor.execute(
                                "SELECT word, definition, roots FROM words WHERE (word LIKE ? OR roots LIKE ?) AND roots != '' AND length(word) BETWEEN 5 AND 16 AND word NOT LIKE '%ed' AND word NOT LIKE '%ing' AND word NOT LIKE '%s' ORDER BY length(word) ASC LIMIT 15",
                                (f"%{root_text}%", f"%{root_text}%")
                            )
                        for r in cursor.fetchall():
                            raw_items.append({"word": r[0], "definition": r[1], "roots": r[2]})
                        conn.close()
                    except Exception as e:
                        print("DB Error:", e)

                results = []
                if raw_items and API_KEY:
                    try:
                        prompt = (
                            "Classify and convert these English vocabulary entries into 3 difficulty levels (Easy, Medium, Advanced) for Hindi learners. "
                            "1) Remove all Greek/Latin non-English script symbols and write clean English root letters only. "
                            "2) Provide Hindi pronunciation, simple everyday conversational Hindi meaning, and clean English+Hindi roots like: 'isos [equal • समान] + therme [warmth • गर्मी]'. "
                            "3) Set level strictly as 'Easy' (daily use), 'Medium' (competitive exams), or 'Advanced' (academic/GRE). "
                            "Return ONLY valid JSON array without markdown: "
                            "[{\"word\": \"Isotherm\", \"word_hi\": \"आइसोथर्म\", \"level\": \"Advanced\", \"meaning_hi\": \"समान तापमान वाली रेखा\", \"roots\": \"isos [equal • समान] + therme [warmth • गर्मी]\"}] "
                            "Input: " + json.dumps(raw_items)
                        )
                        host = "https://generativelanguage" + ".googleapis" + ".com"
                        url = host + "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + API_KEY
                        req = urllib.request.Request(url, data=json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8"), headers={"Content-Type": "application/json"})
                        with urllib.request.urlopen(req, timeout=15) as resp:
                            ai_res = json.loads(resp.read().decode("utf-8"))
                            txt = ai_res["candidates"][0]["content"]["parts"][0]["text"].replace("```json", "").replace("```", "").strip()
                            results = json.loads(txt)
                    except Exception:
                        results = [{"word": i["word"], "word_hi": "", "level": "Medium", "meaning_hi": i["definition"], "roots": i["roots"]} for i in raw_items]
                else:
                    results = [{"word": i["word"], "word_hi": "", "level": "Medium", "meaning_hi": i["definition"], "roots": i["roots"]} for i in raw_items]

                if results:
                    self.server.root_family_cache[root_text] = results

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"words": results}).encode("utf-8"))
            
        elif self.path == "/api/level_tracks":
            content_length = int(self.headers['Content-Length'])
            post_data = json.loads(self.rfile.read(content_length))
            level = post_data.get("level", "1").strip()

            if not hasattr(self.server, "level_track_cache"):
                self.server.level_track_cache = {}

            if level in self.server.level_track_cache:
                results = self.server.level_track_cache[level]
            else:
                raw_items = []
                if os.path.exists("vocab.db"):
                    try:
                        conn = sqlite3.connect("vocab.db")
                        cursor = conn.cursor()
                        if level == "1":
                            cursor.execute("SELECT word, definition, roots FROM words WHERE roots != '' AND length(word) BETWEEN 5 AND 8 AND word NOT LIKE '%ed' AND word NOT LIKE '%ing' AND word NOT LIKE '%s' ORDER BY RANDOM() LIMIT 12")
                        elif level == "2":
                            cursor.execute("SELECT word, definition, roots FROM words WHERE roots != '' AND length(word) BETWEEN 9 AND 11 AND word NOT LIKE '%ed' AND word NOT LIKE '%ing' AND word NOT LIKE '%s' ORDER BY RANDOM() LIMIT 12")
                        else:
                            cursor.execute("SELECT word, definition, roots FROM words WHERE roots != '' AND length(word) BETWEEN 12 AND 16 AND word NOT LIKE '%ed' AND word NOT LIKE '%ing' AND word NOT LIKE '%s' ORDER BY RANDOM() LIMIT 12")
                        for r in cursor.fetchall():
                            raw_items.append({"word": r[0], "definition": r[1], "roots": r[2]})
                        conn.close()
                    except Exception:
                        pass

                results = []
                if raw_items and API_KEY:
                    try:
                        prompt = (
                            "Convert these English words for Hindi learners. Remove all Greek/Latin non-English script symbols. "
                            "Provide Hindi pronunciation, simple everyday Hindi meaning, and clean English+Hindi root breakdown. "
                            "Return ONLY valid JSON array without markdown: "
                            "[{\"word\": \"Benevolent\", \"pron\": \"बेनेवोलेंट\", \"hindi\": \"दयालु / परोपकारी\", \"roots\": \"bene [good • अच्छा] + vol [wish • इच्छा]\"}] "
                            "Input: " + json.dumps(raw_items)
                        )
                        host = "https://generativelanguage" + ".googleapis" + ".com"
                        url = host + "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + API_KEY
                        req = urllib.request.Request(url, data=json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8"), headers={"Content-Type": "application/json"})
                        with urllib.request.urlopen(req, timeout=15) as resp:
                            ai_res = json.loads(resp.read().decode("utf-8"))
                            txt = ai_res["candidates"][0]["content"]["parts"][0]["text"].replace("```json", "").replace("```", "").strip()
                            results = json.loads(txt)
                    except Exception:
                        results = [{"word": i["word"], "pron": "", "hindi": i["definition"], "roots": i["roots"]} for i in raw_items]
                else:
                    results = [{"word": i["word"], "pron": "", "hindi": i["definition"], "roots": i["roots"]} for i in raw_items]

                if results:
                    self.server.level_track_cache[level] = results

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"words": results}).encode("utf-8"))
            
        elif self.path == "/api/suggest":
            content_length = int(self.headers['Content-Length'])
            post_data = json.loads(self.rfile.read(content_length))
            prefix = post_data.get("prefix", "").strip().lower()

            if not hasattr(self.server, "suggest_cache"):
                self.server.suggest_cache = {}

            if len(prefix) < 2:
                suggestions = []
            elif prefix in self.server.suggest_cache:
                suggestions = self.server.suggest_cache[prefix]
            else:
                raw_rows = []
                if os.path.exists("vocab.db"):
                    try:
                        conn = sqlite3.connect("vocab.db")
                        cursor = conn.cursor()
                        cursor.execute(
                            "SELECT word, roots, definition FROM words WHERE word LIKE ? AND roots != '' AND length(word) BETWEEN 5 AND 15 ORDER BY length(word) ASC LIMIT 7",
                            (f"{prefix}%",)
                        )
                        for r in cursor.fetchall():
                            raw_rows.append({"word": r[0], "roots": r[1], "def": r[2]})
                        conn.close()
                    except Exception:
                        pass

                suggestions = []
                if raw_rows and API_KEY:
                    try:
                        prompt = (
                            "For Hindi learners, give simple Hindi pronunciation, 2-3 word everyday Hindi meaning, and clean English root word (no Greek symbols) for each word. "
                            "Return ONLY valid JSON array without markdown: "
                            "[{\"word\": \"Contradict\", \"pron\": \"कॉन्ट्रैडिक्ट\", \"hindi\": \"विरोध करना\", \"root\": \"contra + dict\"}] "
                            "Input: " + json.dumps(raw_rows)
                        )
                        host = "https://generativelanguage" + ".googleapis" + ".com"
                        url = host + "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + API_KEY
                        req = urllib.request.Request(url, data=json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8"), headers={"Content-Type": "application/json"})
                        with urllib.request.urlopen(req, timeout=8) as resp:
                            ai_res = json.loads(resp.read().decode("utf-8"))
                            txt = ai_res["candidates"][0]["content"]["parts"][0]["text"].replace("```json", "").replace("```", "").strip()
                            suggestions = json.loads(txt)
                    except Exception:
                        suggestions = [{"word": i["word"], "pron": "", "hindi": "", "root": i["word"][:4]} for i in raw_rows]
                else:
                    suggestions = [{"word": i["word"], "pron": "", "hindi": "", "root": i["word"][:4]} for i in raw_rows]

                if suggestions:
                    self.server.suggest_cache[prefix] = suggestions

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"suggestions": suggestions}).encode("utf-8"))
            
        elif self.path == "/api/tts":
            content_length = int(self.headers['Content-Length'])
            post_data = json.loads(self.rfile.read(content_length))
            text = post_data.get("text", "").strip()
            if not text and post_data.get("segments"):
                text = " ".join(s.get("text", "") for s in post_data["segments"]).strip()
            rate_pct = post_data.get("rate", "-15%")
            voice = post_data.get("voice", "hi-IN-SwaraNeural")

            import asyncio, edge_tts, io, re
            clean_txt = re.sub(r'[.,/#!$%\^&\*;:{}=\-_`~()\[\]"“”‘’?।<>]', ' ', text)
            clean_txt = re.sub(r'\s+', ' ', clean_txt).strip()

            async def gen_audio():
                comm = edge_tts.Communicate(clean_txt or "hello", voice, rate=rate_pct)
                buf = io.BytesIO()
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        buf.write(chunk["data"])
                return buf.getvalue()

            try:
                audio_bytes = asyncio.run(gen_audio())
                self.send_response(200)
                self.send_header("Content-Type", "audio/mpeg")
                self.send_header("Content-Length", str(len(audio_bytes)))
                self.end_headers()
                self.wfile.write(audio_bytes)
            except Exception as e:
                self.send_response(500)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(e)}).encode("utf-8"))

port = int(os.environ.get("PORT", 8000))
print(f"Server chal raha hai port {port} par...")
HTTPServer(("0.0.0.0", port), VocabHandler).serve_forever()
