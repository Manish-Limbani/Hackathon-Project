import base64
import hashlib
import io
import re
import secrets

import qrcode
from flask import Blueprint, abort, current_app as app, g, jsonify, request
from werkzeug.security import generate_password_hash, check_password_hash
from ..models import (
    db,
    User,
    Session,
    AuditLog,
    Guardian,
    Consent,
    VerificationCode,
    SharingToken,
)
from ..controllers.identity import issue, claims
from ..services.guide import guide
from langsmith import tracing_context

api = Blueprint("api", __name__)
dummy = generate_password_hash(secrets.token_hex())


def value(key, pattern):
    item = g.data.get(key)
    if not isinstance(item, str) or not re.fullmatch(pattern, item):
        abort(400)
    return item


def digest(raw):
    return hashlib.sha256(raw.encode()).hexdigest()


def log(event, alert=False, uid=None):
    db.session.add(
        AuditLog(uid=uid or g.uid, event=event, alert=alert, timestamp=g.now)
    )


@api.post("/register")
@api.post("/login")
def authenticate():
    alias = value("alias", "[a-z][a-z0-9_]{2,23}")
    password = value("password", ".{12,128}")
    user = User.query.filter_by(alias=alias).first()
    if request.path.endswith("register"):
        if user:
            abort(409)
        user = User(
            alias=alias,
            password=generate_password_hash(password, method="scrypt:32768:8:3"),
        )
        db.session.add(user)
        db.session.flush()
        issue(user, int(value("profile", "[01]")) if "profile" in g.data else g.data, app.data_root, app.cipher)
    else:
        if (
            user
            and AuditLog.query.filter_by(uid=user.id, event="failed")
            .filter(AuditLog.timestamp > g.now - 300)
            .count()
            >= 5
        ):
            abort(429)
        if (
            not check_password_hash(user.password if user else dummy, password)
            or not user
        ):
            if user:
                log("failed", True, user.id)
                db.session.commit()
            abort(401)
    raw = secrets.token_urlsafe(32)
    Session.query.filter_by(uid=user.id).delete()
    db.session.add(
        Session(
            uid=user.id,
            digest=digest(raw),
            csrf=secrets.token_urlsafe(32),
            expires=g.now + 1800,
        )
    )
    log("login", uid=user.id)
    db.session.commit()
    response = jsonify(ok=True)
    response.set_cookie(
        "sid",
        raw,
        httponly=True,
        secure=app.config["SECURE"],
        samesite="Strict",
        max_age=1800,
        path="/api",
    )
    return response


@api.post("/logout")
def logout():
    db.session.delete(g.session)
    log("logout")
    db.session.commit()
    response = jsonify(ok=True)
    response.delete_cookie("sid", path="/api")
    return response


@api.post("/codes")
def codes():
    if g.user.verified:
        abort(409)
    VerificationCode.query.filter_by(uid=g.uid).delete()
    result = {}
    for channel in ("email", "mobile"):
        code = str(100000 + secrets.randbelow(900000))
        result[channel] = code
        db.session.add(
            VerificationCode(
                uid=g.uid,
                channel=channel,
                expires=g.now + 300,
                digest=digest(g.session.csrf + code),
            )
        )
    db.session.commit()
    return result


@api.post("/verify")
def verify():
    rows = VerificationCode.query.filter_by(uid=g.uid).all()
    if len(rows) != 2 or any(
        row.expires <= g.now
        or not secrets.compare_digest(
            row.digest, digest(g.session.csrf + value(row.channel, "[0-9]{6}"))
        )
        for row in rows
    ):
        abort(400)
    g.user.verified = True
    VerificationCode.query.filter_by(uid=g.uid).delete()
    log("verified")
    db.session.commit()
    return {"ok": True}


@api.post("/state")
def state():
    result = dict(alias=g.user.alias, csrf=g.session.csrf, verified=g.user.verified)
    if g.user.verified:
        result.update(
            identity=claims(g.uid, app.cipher),
            consents=[
                dict(
                    id=c.id,
                    fields=c.fields.split(","),
                    expires=c.expires,
                    revoked=c.revoked,
                )
                for c in Consent.query.filter_by(uid=g.uid)
                .order_by(Consent.id.desc())
            ],
            events=[
                dict(event=e.event, time=e.timestamp, alert=e.alert)
                for e in AuditLog.query.filter_by(uid=g.uid)
                .order_by(AuditLog.id.desc())
                .limit(60)
            ],
            guardians=[
                db.session.get(User, r.helper).alias
                for r in Guardian.query.filter_by(uid=g.uid)
            ],
            helping=[
                dict(
                    alias=db.session.get(User, r.uid).alias,
                    alerts=AuditLog.query.filter_by(uid=r.uid, alert=True).count(),
                )
                for r in Guardian.query.filter_by(helper=g.uid)
            ],
        )
    return result


@api.post("/guardian")
def guardian():
    user = User.query.filter_by(
        alias=value("alias", "[a-z][a-z0-9_]{2,23}"), verified=True
    ).first()
    if not user or user.id == g.uid:
        abort(400)
    Guardian.query.filter_by(uid=g.uid, helper=user.id).delete()
    add = value("mode", "add|remove") == "add"
    if add:
        db.session.add(Guardian(uid=g.uid, helper=user.id))
    log("added" if add else "removed", add)
    db.session.commit()
    return {"ok": True}


@api.post("/share")
def share():
    available = claims(g.uid, app.cipher)
    fields = g.data.get("fields")
    if (
        not isinstance(fields, list)
        or not 1 <= len(fields) <= 9
        or any(not isinstance(f,str) or f not in available for f in fields)
    ):
        abort(400)
    if g.data.get("confirmed") is not True:
        abort(403)
    if g.data.get("offline") is True:
        text = "FICTIONAL DEMO\n" + "\n".join(
            f"{'18 or older' if k=='adult' else 'Date of birth' if k=='born' else k.title()}: {available[k]}"
            for k in dict.fromkeys(fields))
        image = io.BytesIO()
        qrcode.make(text).save(image,format="PNG")
        log("offline")
        db.session.commit()
        return {"offlineQR":base64.b64encode(image.getvalue()).decode()}
    c = Consent(
        uid=g.uid,
        fields=",".join(dict.fromkeys(fields)),
        expires=g.now + int(value("minutes", "1|5|15")) * 60,
    )
    db.session.add(c)
    db.session.flush()
    raw = secrets.token_urlsafe(32)
    db.session.add(SharingToken(consent=c.id, digest=digest(raw)))
    log("shared")
    image = io.BytesIO()
    link = app.config.get("VERIFY_URL",request.host_url.rstrip("/")) + "/#verify=" + raw
    qrcode.make(link).save(image, format="PNG")
    result = dict(
        token=raw, link=link,
        qr=base64.b64encode(image.getvalue()).decode(),
        id=c.id,
        expires=c.expires,
    )
    db.session.commit()
    return result


@api.post("/revoke")
def revoke():
    cid = g.data.get("id")
    if type(cid) is not int or not 0 < cid < 2**63:
        abort(400)
    c = Consent.query.filter_by(id=cid, uid=g.uid).first_or_404()
    c.revoked = True
    log("revoked")
    db.session.commit()
    return {"ok": True}


@api.post("/redeem")
def redeem():
    token = SharingToken.query.filter_by(
        digest=digest(value("token", "[A-Za-z0-9_-]{43}"))
    ).first_or_404()
    c = db.session.get(Consent, token.consent)
    if c.revoked or c.expires <= g.now:
        log("blocked", True, c.uid)
        db.session.commit()
        abort(410)
    record = claims(c.uid, app.cipher)
    log("viewed", uid=c.uid)
    db.session.commit()
    return {f: record[f] for f in c.fields.split(",")}


@api.post("/guide")
def assist():
    with tracing_context(enabled=False):
        result = guide.invoke({"question": value("question", ".{1,80}")})
    return {k: result[k] for k in ("page", "age_only")}


@api.post("/voice")
def voice():
    from ..services.voice import recognize
    return {"word": recognize(value("audio", "[a-zA-Z0-9+/=]{100,215000}"), g.data.get("navigation") is True)}


@api.post("/gesture")
def gesture():
    from ..services.hands import recognize

    return {"count": recognize(value("frame", "[a-zA-Z0-9+/=]{100,300000}"))}
