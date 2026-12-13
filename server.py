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

import hashlib

def init_ai_cache():
    try:
        conn = sqlite3.connect("vocab.db")
        conn.execute("CREATE TABLE IF NOT EXISTS ai_cache (cache_key TEXT PRIMARY KEY, response_json TEXT)")
        conn.commit()
        conn.close()
    except Exception:
        pass

init_ai_cache()

def get_cached_ai(key):
    try:
        conn = sqlite3.connect("vocab.db")
        cur = conn.cursor()
        cur.execute("SELECT response_json FROM ai_cache WHERE cache_key = ?", (key,))
        row = cur.fetchone()
        conn.close()
        if row:
            return json.loads(row[0])
    except Exception:
        pass
    return None

def save_cached_ai(key, data_obj):
    try:
        conn = sqlite3.connect("vocab.db")
        conn.execute("INSERT OR REPLACE INTO ai_cache (cache_key, response_json) VALUES (?, ?)", (key, json.dumps(data_obj)))
        conn.commit()
        conn.close()
    except Exception:
        pass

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

            raw_sig = f"{word.lower()}::{prompt[:140]}"
            c_key = hashlib.sha256(raw_sig.encode("utf-8")).hexdigest()
            cached_res = get_cached_ai(c_key)
            if cached_res:
                cached_res["from_cache"] = True
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps(cached_res).encode("utf-8"))
                return

            db_info = lookup_local_db(word)
            if db_info:
                prompt += f"\n\n[VERIFIED ETYMOLOGY DATABASE INFO for '{word}': Roots = {db_info['roots']} | English Definition = {db_info['definition']}. Use this verified root breakdown as your primary reference!]"

            host = "https://generativelanguage" + ".googleapis" + ".com"
            path = "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + API_KEY
            url = host + path

            req_body = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
            req = urllib.request.Request(url, data=req_body, headers={"Content-Type": "application/json"})

            try:
                with urllib.request.urlopen(req, timeout=12) as resp:
                    res_data = json.loads(resp.read().decode("utf-8"))
                    res_data["from_db"] = bool(db_info)
                    if "candidates" in res_data:
                        save_cached_ai(c_key, res_data)
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    self.wfile.write(json.dumps(res_data).encode("utf-8"))
            except Exception as e:
                self.send_response(500)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps({"error": {"message": str(e)}}).encode("utf-8"))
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
            refresh = bool(post_data.get("refresh", False))

            if not hasattr(self.server, "level_track_cache"):
                self.server.level_track_cache = {}

            if not refresh and level in self.server.level_track_cache:
                results = self.server.level_track_cache[level]
            else:
                raw_items = []
                if os.path.exists("vocab.db"):
                    try:
                        conn = sqlite3.connect("vocab.db")
                        cursor = conn.cursor()
                        len_cond = "BETWEEN 5 AND 8" if level == "1" else "BETWEEN 9 AND 11" if level == "2" else "BETWEEN 12 AND 15"
                        cursor.execute(
                            f"SELECT word, definition, roots FROM words WHERE roots != '' AND length(word) {len_cond} "
                            "AND word NOT LIKE '%ed' AND word NOT LIKE '%ing' AND word NOT LIKE '%s' "
                            "AND word NOT LIKE '%ite' AND word NOT LIKE '%one' AND word NOT LIKE '%ate' AND word NOT LIKE '%oid' AND word NOT LIKE '%ium' AND word NOT LIKE '%osis' "
                            "ORDER BY RANDOM() LIMIT 10"
                        )
                        for r in cursor.fetchall():
                            raw_items.append({"word": r[0], "definition": r[1], "roots": r[2]})
                        conn.close()
                    except Exception:
                        pass

                results = []
                if raw_items and API_KEY:
                    try:
                        lvl_desc = "everyday useful English words" if level == "1" else "competitive exam (SSC/Banking/IELTS) words" if level == "2" else "high-frequency GRE/academic words"
                        prompt = (
                            f"Select 8 genuine, practical {lvl_desc} from the input (replace any rare scientific/chemical/biological Latin term with a common practical word of the same length). "
                            "Remove all Greek/Latin script symbols. Provide Hindi pronunciation, simple everyday Hindi meaning, and clean English+Hindi root breakdown. "
                            "Return ONLY valid JSON array without markdown: "
                            "[{\"word\": \"Benevolent\", \"pron\": \"बेनेवोलेंट\", \"hindi\": \"दयालु / परोपकारी\", \"roots\": \"bene [good • अच्छा] + vol [wish • इच्छा]\"}] "
                            "Input: " + json.dumps(raw_items)
                        )
                        host = "https://generativelanguage" + ".googleapis" + ".com"
                        url = host + "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + API_KEY
                        req = urllib.request.Request(url, data=json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8"), headers={"Content-Type": "application/json"})
                        with urllib.request.urlopen(req, timeout=25) as resp:
                            ai_res = json.loads(resp.read().decode("utf-8"))
                            txt = ai_res["candidates"][0]["content"]["parts"][0]["text"].replace("```json", "").replace("```", "").strip()
                            results = json.loads(txt)[:8]
                    except Exception:
                        results = [{"word": i["word"], "pron": "", "hindi": i["definition"], "roots": i["roots"]} for i in raw_items[:8]]
                else:
                    results = [{"word": i["word"], "pron": "", "hindi": i["definition"], "roots": i["roots"]} for i in raw_items[:8]]

                if results:
                    self.server.level_track_cache[level] = results

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"words": results}).encode("utf-8"))

        elif self.path == "/api/reverse_find":
            content_length = int(self.headers['Content-Length'])
            post_data = json.loads(self.rfile.read(content_length))
            idea = post_data.get("idea", "").strip()
            results = []
            if idea and API_KEY:
                try:
                    prompt = (
                        f"A Hindi learner wants the exact English vocabulary words for this meaning/idea: '{idea}'. "
                        "Give 5 best, most practical English words that match this meaning, broken down by their roots (no Greek/Latin symbols). "
                        "Return ONLY valid JSON array without markdown: "
                        "[{\"word\": \"Omnipresent\", \"pron\": \"ऑम्निप्रेज़ेंट\", \"hindi\": \"जो हर जगह मौजूद हो (सर्वव्यापी)\", \"roots\": \"omni [all • सब जगह] + present [existing • मौजूद]\"}] "
                    )
                    host = "https://generativelanguage" + ".googleapis" + ".com"
                    url = host + "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + API_KEY
                    req = urllib.request.Request(url, data=json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8"), headers={"Content-Type": "application/json"})
                    with urllib.request.urlopen(req, timeout=20) as resp:
                        ai_res = json.loads(resp.read().decode("utf-8"))
                        txt = ai_res["candidates"][0]["content"]["parts"][0]["text"].replace("```json", "").replace("```", "").strip()
                        results = json.loads(txt)
                except Exception:
                    pass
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
                            "SELECT word, roots, definition FROM words WHERE word LIKE ? AND roots != '' AND length(word) BETWEEN 5 AND 15 AND word NOT LIKE '%s' ORDER BY length(word) ASC LIMIT 7",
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
                        suggestions = [{"word": i["word"], "pron": "", "hindi": "", "root": i["word"][:4]} for i in raw_items] if False else [{"word": i["word"], "pron": "", "hindi": "", "root": i["word"][:4]} for i in raw_rows]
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
            rate = post_data.get("rate", "-15%")
            voice = post_data.get("voice", "hi-IN-SwaraNeural")
            try:
                import asyncio, edge_tts
                async def gen_audio():
                    communicate = edge_tts.Communicate(text, voice, rate=rate)
                    audio_bytes = b""
                    async for chunk in communicate.stream():
                        if chunk["type"] == "audio":
                            audio_bytes += chunk["data"]
                    return audio_bytes
                audio_data = asyncio.run(gen_audio())
                self.send_response(200)
                self.send_header("Content-Type", "audio/mpeg")
                self.end_headers()
                self.wfile.write(audio_data)
            except Exception as e:
                self.send_response(500)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(e)}).encode("utf-8"))

        elif self.path == "/api/moral_story":
            content_length = int(self.headers['Content-Length'])
            post_data = json.loads(self.rfile.read(content_length))
            user_words = post_data.get("words", "").strip()
            used_themes = post_data.get("used_themes", [])

            db_seeds = []
            if os.path.exists("vocab.db"):
                try:
                    conn = sqlite3.connect("vocab.db")
                    cursor = conn.cursor()
                    for len_cond in ["BETWEEN 5 AND 7", "BETWEEN 8 AND 10", "BETWEEN 11 AND 14"]:
                        cursor.execute(
                            f"SELECT word, roots, definition FROM words WHERE roots != '' AND length(word) {len_cond} "
                            "AND word NOT LIKE '%ed' AND word NOT LIKE '%ing' AND word NOT LIKE '%s' "
                            "AND word NOT LIKE '%ite' AND word NOT LIKE '%one' AND word NOT LIKE '%ate' AND word NOT LIKE '%oid' AND word NOT LIKE '%ium' AND word NOT LIKE '%osis' "
                            "ORDER BY RANDOM() LIMIT 3"
                        )
                        for r in cursor.fetchall():
                            db_seeds.append({"word": r[0], "roots": r[1], "def": r[2]})
                    conn.close()
                except Exception:
                    pass

            story_data = {"title_hi": "", "title_en": "", "theme_id": "", "moral_hi": "", "moral_en": "", "scenes": [], "extracted": []}
            if API_KEY:
                try:
                    avoid_str = ", ".join(used_themes[-12:]) if used_themes else "none"
                    seed_instruction = f"User requested focus words/topic: '{user_words}'. Also blend suitable words from these verified dictionary entries: {json.dumps(db_seeds)}." if user_words else f"Pick natural words from these verified dictionary entries (Easy, Medium, Advanced) that fit seamlessly without forcing or breaking the story theme: {json.dumps(db_seeds)}."
                    prompt = (
                        "Write a short, cohesive, meaningful MORAL story (4 to 5 concise connected scenes) in BOTH Hindi (Devanagari) and natural English. "
                        f"Avoid repeating these past themes: [{avoid_str}]. "
                        f"{seed_instruction} "
                        "Rules: "
                        "1) Keep each scene crisp (1-2 short sentences) so the story flows naturally without getting cut off. "
                        "2) Naturally include Easy, Medium, and Advanced English words along with practical Synonyms and Antonyms, wrapped in **word**. "
                        "3) Pick visual_type strictly from: 'balance', 'journey', 'wisdom', 'nature', or 'harmony'. "
                        "4) In 'extracted', list the key English vocabulary words used in the story (up to 12 best words) with 'word', 'level' ('Easy'/'Medium'/'Advanced'), 'role' ('Core'/'Synonym'/'Antonym'), 'root' (clean English+Hindi root, no Greek symbols), and 'hindi' meaning. "
                        "Return ONLY valid JSON without markdown: "
                        "{\"theme_id\": \"honesty_merchant\", \"title_hi\": \"सच्चाई की कसौटी\", \"title_en\": \"The Test of Honesty\", "
                        "\"moral_hi\": \"ईमानदारी सबसे स्थायी पूँजी है।\", \"moral_en\": \"Honesty is the most enduring wealth.\", "
                        "\"scenes\": [{\"visual_type\": \"balance\", \"root_note\": \"Bene (अच्छा) + Vol (इच्छा)\", "
                        "\"hi\": \"एक **benevolent** व्यापारी हमेशा निष्पक्ष व्यवहार करता था।\", "
                        "\"en\": \"A **benevolent** merchant always acted with **impartial** fairness.\"}], "
                        "\"extracted\": [{\"word\": \"Benevolent\", \"level\": \"Medium\", \"role\": \"Core\", \"root\": \"Bene [अच्छा] + Vol [इच्छा]\", \"hindi\": \"दयालु / परोपकारी\"}]}"
                    )
                    host = "https://generativelanguage" + ".googleapis" + ".com"
                    url = host + "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + API_KEY
                    req = urllib.request.Request(url, data=json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8"), headers={"Content-Type": "application/json"})
                    with urllib.request.urlopen(req, timeout=35) as resp:
   
                        ai_res = json.loads(resp.read().decode("utf-8"))
                        txt = ai_res["candidates"][0]["content"]["parts"][0]["text"].replace("```json", "").replace("```", "").strip()
                        story_data = json.loads(txt)
                except Exception as e:
                    story_data["error"] = str(e)

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(story_data).encode("utf-8"))

port = int(os.environ.get("PORT", 8000))
print(f"Server chal raha hai port {port} par...")
HTTPServer(("0.0.0.0", port), VocabHandler).serve_forever()
