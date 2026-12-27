import base64
from types import SimpleNamespace
from .test_api import account, send
from backend.app import create_app
from backend.services.hands import classify, cv2, np


def test_qr_and_camera():
    client = account(create_app(True))
    result = send(client, "share", fields=["adult"], minutes="1", confirmed=True).json
    pixels = cv2.imdecode(np.frombuffer(base64.b64decode(result["qr"]), np.uint8), 0)
    assert cv2.QRCodeDetector().detectAndDecode(pixels)[0] == result["link"]
    assert result["link"].endswith("/#verify=" + result["token"])
    offline = send(client,"share",fields=["city"],offline=True,confirmed=True).json
    qr = cv2.imdecode(np.frombuffer(base64.b64decode(offline["offlineQR"]), np.uint8),0)
    assert cv2.QRCodeDetector().detectAndDecode(qr)[0]=="FICTIONAL DEMO\nCity: Chennai"
    blank = cv2.imencode(".jpg", np.zeros((240, 320, 3), np.uint8))[1]
    assert send(client, "gesture", frame=base64.b64encode(blank).decode()).json == {"count": 0}
    points = [SimpleNamespace(y=1) for _ in range(21)]
    points[8].y = 0
    assert classify(points) == 1
    points[12].y = 0
    assert classify(points) == 2
