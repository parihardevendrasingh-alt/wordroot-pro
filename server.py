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

            results = []
            if os.path.exists("vocab.db") and len(root_text) >= 2:
                try:
                    conn = sqlite3.connect("vocab.db")
                    cursor = conn.cursor()
                    cursor.execute(
                        "SELECT word, definition, roots FROM words WHERE (word LIKE ? OR roots LIKE ?) AND length(word) BETWEEN 5 AND 15 AND word NOT LIKE '%ed' AND word NOT LIKE '%ing' AND word NOT LIKE '%s' ORDER BY length(word) ASC LIMIT 15",
                        (f"%{root_text}%", f"%{root_text}%")
                    )

                    rows = cursor.fetchall()
                    conn.close()
                    for r in rows:
                        results.append({"word": r[0], "definition": r[1], "roots": r[2]})
                except Exception as e:
                    print("DB Error:", e)

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"words": results}).encode("utf-8"))
        elif self.path == "/api/tts":
            content_length = int(self.headers['Content-Length'])
            post_data = json.loads(self.rfile.read(content_length))
            segments = post_data.get("segments", [])
            rate_pct = post_data.get("rate", "-12%")
            voice = post_data.get("voice", "hi-IN-SwaraNeural")

            import asyncio, edge_tts, io, re
            ssml_parts = [f'<speak version="1.0" xmlns="http://w3.org" xml:lang="hi-IN"><voice name="{voice}"><prosody rate="{rate_pct}">']
            for seg in segments:
                txt = re.sub(r'[.,/#!$%\^&\*;:{}=\-_`~()\[\]"“”‘’?।]', ' ', seg.get("text", ""))
                txt = re.sub(r'\s+', ' ', txt).strip()
                if txt:
                    ssml_parts.append(txt)
                pause_ms = int(seg.get("pause", 0))
                if pause_ms > 0:
                    ssml_parts.append(f'<break time="{pause_ms}ms"/>')
            ssml_parts.append('</prosody></voice></speak>')
            ssml = "".join(ssml_parts)

            async def gen_audio():
                comm = edge_tts.Communicate(ssml, voice)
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
