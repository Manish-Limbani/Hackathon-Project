from pathlib import Path
import base64
import os
from threading import Lock

os.environ["OPENCV_IO_MAX_IMAGE_PIXELS"] = "307200"
import cv2
import mediapipe as mp
import numpy as np
from flask import abort

lock = Lock()
model = None


def classify(points):
    up = [points[i].y < points[i - 2].y for i in (8, 12, 16, 20)]
    if up == [True, False, False, False]:
        return 1
    if up == [True, True, False, False]:
        return 2
    return 0


def recognize(frame):
    global model
    try:
        raw = base64.b64decode(frame, validate=True)
        if not raw.startswith(b"\xff\xd8"):
            abort(400)
        image = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
        if image is None or image.shape[:2] != (240, 320):
            abort(400)
    except (ValueError, cv2.error):
        abort(400)
    with lock:
        if model is None:
            model = mp.tasks.vision.HandLandmarker.create_from_model_path(
                str(Path(__file__).with_name("hand.task"))
            )
        rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        result = model.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb))
    return classify(result.hand_landmarks[0]) if result.hand_landmarks else 0
