"""Short English commands only. Audio stays in memory."""
import base64
import json
from pathlib import Path
from threading import Lock
from flask import abort
from vosk import Model, KaldiRecognizer, SetLogLevel

lock = Lock()
model = None
SetLogLevel(-1)


def recognize(encoded, navigation):
    global model
    try:
        audio = base64.b64decode(encoded, validate=True)
    except ValueError:
        abort(400)
    if len(audio) % 2 or len(audio) > 160000:
        abort(400)
    words = ["home", "verify", "history"] if navigation else ["yes", "no", "include", "skip"]
    with lock:
        if model is None:
            model = Model(str(Path(__file__).with_name("vosk-model-small-en-us-0.15")))
        reader = KaldiRecognizer(model, 16000, json.dumps(words + ["[unk]"]))
        reader.SetWords(True)
        reader.AcceptWaveform(audio)
        result = json.loads(reader.FinalResult())
    if result["text"] in words and result["result"][0]["conf"] >= 0.70:
        return result["text"]
    return ""
