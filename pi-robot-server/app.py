"""
pi-robot-server/app.py

MockMate Robot - Raspberry Pi Zero 2 W side Flask server.
Ithu dhaan robot oda "face and ears" - laptop (brain) kitta irundhu
commands vaangi speak/led/head-move/listen pandrom.

Dependency-light ah vechurukken, Pi Zero 2 W romba limited resources
so heavy libraries avoid pannirukken.

Run pannurathukku:
    python3 app.py
(default port 5000, 0.0.0.0 la bind aagum so laptop access panna mudiyum)
"""

import io
import os
import time
import wave
import threading
import requests
from flask import Flask, request, jsonify

app = Flask(__name__)

# ---------------------------------------------------------------------------
# Config - laptop oda IP/URL, idha robot Pi la set pannanum
# ---------------------------------------------------------------------------
LAPTOP_SUBMIT_ANSWER_URL = os.environ.get(
    "LAPTOP_SUBMIT_ANSWER_URL", "http://192.168.1.100:3000/api/robot/submit-answer"
)

# LED colors -> RGB mapping (WS2812B NeoPixel)
LED_COLORS = {
    "blue": (0, 0, 255),      # idle
    "green": (0, 255, 0),     # listening
    "red": (255, 0, 0),       # processing
}

# ---------------------------------------------------------------------------
# Hardware init - try/except so vecha, hardware illama kooda server test
# panna mudiyum (dev/simulation mode)
# ---------------------------------------------------------------------------
try:
    import board
    import neopixel

    NUM_PIXELS = 8  # ring/strip la irukra pixel count, board ku match pannunga
    pixels = neopixel.NeoPixel(board.D18, NUM_PIXELS, brightness=0.3, auto_write=True)
    HARDWARE_LED = True
except Exception as e:
    print(f"[WARN] NeoPixel init failed, running in simulation mode: {e}")
    pixels = None
    HARDWARE_LED = False

try:
    from gpiozero import AngularServo

    # SG90 servo pulse width range - most SG90s use 500-2400us
    pan_servo = AngularServo(17, min_angle=0, max_angle=180, min_pulse_width=0.0005, max_pulse_width=0.0024)
    tilt_servo = AngularServo(27, min_angle=0, max_angle=180, min_pulse_width=0.0005, max_pulse_width=0.0024)
    HARDWARE_SERVO = True
except Exception as e:
    print(f"[WARN] Servo init failed, running in simulation mode: {e}")
    pan_servo = None
    tilt_servo = None
    HARDWARE_SERVO = False

try:
    import sounddevice as sd

    HARDWARE_AUDIO = True
except Exception as e:
    print(f"[WARN] sounddevice init failed, running in simulation mode: {e}")
    sd = None
    HARDWARE_AUDIO = False


# ---------------------------------------------------------------------------
# /speak - text -> speech, play through I2S speaker (MAX98357A)
# ---------------------------------------------------------------------------
@app.route("/speak", methods=["POST"])
def speak():
    data = request.get_json(force=True) or {}
    text = data.get("text", "")

    if not text:
        return jsonify({"success": False, "error": "text required"}), 400

    print(f"[SPEAK] {text}")

    def _speak():
        try:
            import pyttsx3

            engine = pyttsx3.init()
            # I2S output device Pi audio config la default output ah set
            # pannunga (asound.conf), pyttsx3 kudukra default device use pannum
            engine.say(text)
            engine.runAndWait()
        except Exception as e:
            # pyttsx3 illena or fail aana, simulation - console log mattum
            print(f"[SIM-SPEAK] TTS unavailable, would say: {text} ({e})")

    # Blocking aagama background thread la run pandrom, HTTP response fast ah return aagum
    threading.Thread(target=_speak, daemon=True).start()

    return jsonify({"success": True})


# ---------------------------------------------------------------------------
# /led - set NeoPixel color (blue=idle, green=listening, red=processing)
# ---------------------------------------------------------------------------
@app.route("/led", methods=["POST"])
def led():
    data = request.get_json(force=True) or {}
    color = data.get("color", "blue")

    if color not in LED_COLORS:
        return jsonify({"success": False, "error": "invalid color"}), 400

    rgb = LED_COLORS[color]
    print(f"[LED] -> {color} {rgb}")

    if HARDWARE_LED and pixels is not None:
        pixels.fill(rgb)
    # else: simulation mode, console log mattum podhum

    return jsonify({"success": True, "color": color})


# ---------------------------------------------------------------------------
# /head-move - pan/tilt servo angles
# ---------------------------------------------------------------------------
@app.route("/head-move", methods=["POST"])
def head_move():
    data = request.get_json(force=True) or {}
    pan = data.get("pan", 90)
    tilt = data.get("tilt", 90)

    # 0-180 range clamp pandrom, servo damage aagama irukanumla
    pan = max(0, min(180, pan))
    tilt = max(0, min(180, tilt))

    print(f"[HEAD-MOVE] pan={pan} tilt={tilt}")

    if HARDWARE_SERVO and pan_servo is not None:
        pan_servo.angle = pan
        tilt_servo.angle = tilt

    return jsonify({"success": True, "pan": pan, "tilt": tilt})


# ---------------------------------------------------------------------------
# /listen - record from INMP441 mic, POST WAV to laptop's submit-answer
# ---------------------------------------------------------------------------
@app.route("/listen", methods=["POST"])
def listen():
    data = request.get_json(force=True) or {}
    session_id = data.get("sessionId")
    duration = data.get("duration", 15)  # default 15 seconds max recording

    if not session_id:
        return jsonify({"success": False, "error": "sessionId required"}), 400

    print(f"[LISTEN] Recording for session {session_id}, up to {duration}s")

    if not HARDWARE_AUDIO:
        return jsonify({
            "success": False,
            "error": "Audio hardware unavailable (simulation mode) - cannot record",
        }), 503

    sample_rate = 16000  # Whisper-friendly sample rate
    channels = 1

    try:
        recording = sd.rec(
            int(duration * sample_rate), samplerate=sample_rate, channels=channels, dtype="int16"
        )
        sd.wait()  # recording mudiyara varaikkum wait pandrom

        # In-memory WAV file build pandrom (disk I/O minimize pannurathukku)
        buffer = io.BytesIO()
        with wave.open(buffer, "wb") as wf:
            wf.setnchannels(channels)
            wf.setsampwidth(2)  # int16 = 2 bytes
            wf.setframerate(sample_rate)
            wf.writeframes(recording.tobytes())
        buffer.seek(0)

        # Laptop ku audio POST pandrom
        files = {"audio": ("answer.wav", buffer, "audio/wav")}
        payload = {"sessionId": session_id}
        resp = requests.post(
            LAPTOP_SUBMIT_ANSWER_URL, files=files, data=payload, timeout=30
        )

        return jsonify({
            "success": True,
            "forwarded": resp.ok,
            "laptop_status": resp.status_code,
        })

    except Exception as e:
        print(f"[ERROR] Recording/upload failed: {e}")
        return jsonify({"success": False, "error": str(e)}), 500


# ---------------------------------------------------------------------------
# Health check - laptop side ku Pi reachable ah nu check pannikkalam
# ---------------------------------------------------------------------------
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "hardware": {
            "led": HARDWARE_LED,
            "servo": HARDWARE_SERVO,
            "audio": HARDWARE_AUDIO,
        },
    })


if __name__ == "__main__":
    # 0.0.0.0 la bind pandrom so same WiFi network la irukra laptop access panna mudiyum
    app.run(host="0.0.0.0", port=5000, debug=False)
