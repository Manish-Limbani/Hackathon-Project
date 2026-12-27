import hashlib
import os
import secrets
import time
from collections import defaultdict, deque
from threading import Lock
from pathlib import Path

from cryptography.fernet import Fernet
from dotenv import load_dotenv
from flask import Flask, abort, g, request, send_from_directory
from werkzeug.exceptions import HTTPException
from sqlalchemy.exc import IntegrityError
from .models import db, Session, User
from .routes.api import api

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")


def create_app(test=False):
    app = Flask(__name__, static_folder=None)
    root = ROOT / "database"
    folder = root / "storage"
    folder.mkdir(exist_ok=True)
    key = Fernet.generate_key() if test else os.getenv("DATA_KEY")
    if not key:
        path = folder / "local.key"
        if not path.exists():
            if (folder / "demo.sqlite").exists():
                raise RuntimeError("Restore original encryption key")
            with path.open("xb") as out:
                out.write(Fernet.generate_key())
        key = path.read_bytes()
    app.config.update(
        TESTING=test,
        MAX_CONTENT_LENGTH=350000,
        SQLALCHEMY_DATABASE_URI="sqlite://"
        if test
        else "sqlite:///" + str(folder / "demo.sqlite"),
        TRUSTED_HOSTS=["localhost", "127.0.0.1"],
        SECURE=os.getenv("COOKIE_SECURE") == "1",
    )
    app.cipher = Fernet(key)
    app.data_root = root
    db.init_app(app)
    with app.app_context():
        db.create_all()

    buckets = defaultdict(deque)
    lock = Lock()

    @app.before_request
    def guard():
        if not request.path.startswith("/api/"):
            return
        if (
            request.method != "POST"
            or not request.is_json
            or request.headers.get("X-App") != "demo"
        ):
            abort(403)
        if request.headers.get("Sec-Fetch-Site", "same-origin") != "same-origin":
            abort(403)
        body = request.get_json()
        if not isinstance(body, dict):
            abort(400)
        g.data = body
        g.now = int(time.time())
        action = request.path.split("/")[-1]
        limit = {
            "login": 10,
            "register": 6,
            "verify": 6,
            "redeem": 20,
            "gesture": 180, "voice": 20,
        }.get(action, 100)
        with lock:
            q = buckets[(request.remote_addr, action if limit != 100 else "general")]
            while q and q[0] <= g.now - 60:
                q.popleft()
            if len(q) >= limit:
                abort(429)
            q.append(g.now)
        if (
            action in ("login", "register", "redeem", "voice")
            and request.path == "/api/" + action
        ):
            return
        digest = hashlib.sha256(request.cookies.get("sid", "").encode()).hexdigest()
        g.session = Session.query.filter_by(digest=digest).first()
        if not g.session or g.session.expires <= g.now:
            abort(401)
        g.user = db.session.get(User, g.session.uid)
        g.uid = g.user.id
        if action != "state" and request.headers.get("X-CSRF") != g.session.csrf:
            abort(403)
        if not g.user.verified and action not in ("state", "verify", "codes", "logout"):
            abort(403)

    @app.after_request
    def protect(response):
        response.headers.update(
            {
                "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'",
                "Permissions-Policy": "camera=(self), microphone=(self), geolocation=()",
                "Cache-Control": "no-store",
                "X-Frame-Options": "DENY",
                "X-Content-Type-Options": "nosniff",
                "Referrer-Policy": "no-referrer",
            }
        )
        return response

    @app.errorhandler(HTTPException)
    def error(exc):
        return {"error": exc.code}, exc.code

    @app.errorhandler(IntegrityError)
    def conflict(exc):
        db.session.rollback()
        return {"error": 409}, 409

    @app.get("/")
    @app.get("/assets/<path:name>")
    def site(name=None):
        return send_from_directory(
            ROOT / "frontend/dist", "assets/" + name if name else "index.html"
        )

    app.register_blueprint(api, url_prefix="/api")
    return app


if __name__ == "__main__":
    from waitress import serve

    app = create_app()
    ip = os.getenv("DEMO_LAN_IP")
    if ip:
        import ipaddress
        from threading import Thread
        from waitress import create_server
        from werkzeug.wrappers import Response
        addr = ipaddress.IPv4Address(ip)
        if not addr.is_private or addr.is_loopback:
            raise ValueError("Use a private Wi-Fi IPv4 address")
        app.config["TRUSTED_HOSTS"].append(ip)
        app.config["VERIFY_URL"] = "http://" + ip + ":5020"

        def verifier(env, start):
            path = env["PATH_INFO"]
            if path in ("/", "/api/redeem") or path.startswith("/assets/"):
                env.pop("HTTP_COOKIE",None)
                return app(env,start)
            return Response(status=403)(env,start)

        server = create_server(verifier, host=ip, port=5020)
        Thread(target=server.run, daemon=True).start()
    serve(app, host="127.0.0.1", port=int(os.getenv("WALLET_PORT","5019")))

