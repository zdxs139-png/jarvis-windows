"""JARVIS 백엔드 서버 - Windows + Groq 무료 버전"""
import os, requests
from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app, origins=["*"])

client = Groq(api_key=os.getenv("GROQ_API_KEY"))
ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY")
ELEVENLABS_VOICE_ID = os.getenv("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM")
USER_NAME = os.getenv("USER_NAME", "sir")

conversation_history = []

SYSTEM_PROMPT = f"""You are J.A.R.V.I.S. (Just A Rather Very Intelligent System), a personal AI assistant.
You are speaking to {USER_NAME}. Be helpful, slightly formal but warm, concise and efficient.
Keep responses conversational and brief since they will be spoken aloud.
You can help with any task: answering questions, writing, coding, analysis, etc.
Respond in the same language the user speaks to you in.
If spoken to in Korean, respond naturally in Korean."""

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "message": "J.A.R.V.I.S. Server is online (Groq)"})

@app.route("/api/config", methods=["GET"])
def config():
    return jsonify({"elevenlabs": bool(ELEVENLABS_API_KEY)})

@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.get_json()
    user_message = data.get("message", "").strip()
    if not user_message:
        return jsonify({"error": "메시지가 없습니다"}), 400

    conversation_history.append({"role": "user", "content": user_message})

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "system", "content": SYSTEM_PROMPT}] + conversation_history,
        max_tokens=1024,
        temperature=0.7,
    )
    assistant_text = response.choices[0].message.content
    conversation_history.append({"role": "assistant", "content": assistant_text})

    if len(conversation_history) > 20:
        conversation_history.pop(0)
        conversation_history.pop(0)

    return jsonify({"response": assistant_text})

@app.route("/api/speak", methods=["POST"])
def speak():
    data = request.get_json()
    text = data.get("text", "").strip()
    if not text:
        return jsonify({"error": "텍스트가 없습니다"}), 400

    if not ELEVENLABS_API_KEY:
        return jsonify({"use_browser_tts": True, "text": text}), 200

    url = f"https://api.elevenlabs.io/v1/text-to-speech/{ELEVENLABS_VOICE_ID}"
    headers = {"Accept": "audio/mpeg", "Content-Type": "application/json", "xi-api-key": ELEVENLABS_API_KEY}
    payload = {"text": text, "model_id": "eleven_multilingual_v2",
               "voice_settings": {"stability": 0.5, "similarity_boost": 0.75}}
    r = requests.post(url, json=payload, headers=headers)
    if r.status_code != 200:
        return jsonify({"error": f"ElevenLabs 오류: {r.text}"}), 500
    return Response(r.content, mimetype="audio/mpeg")

@app.route("/api/reset", methods=["POST"])
def reset():
    conversation_history.clear()
    return jsonify({"message": "대화 기록 초기화 완료"})

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8340))
    use_ssl = os.path.exists("certs/cert.pem") and os.path.exists("certs/key.pem")
    if use_ssl:
        print(f"[OK] J.A.R.V.I.S. (Groq) -> https://localhost:{port}")
        app.run(host="0.0.0.0", port=port, debug=False,
                ssl_context=("certs/cert.pem", "certs/key.pem"))
    else:
        print(f"[OK] J.A.R.V.I.S. (Groq) -> http://localhost:{port}")
        app.run(host="0.0.0.0", port=port, debug=False)
