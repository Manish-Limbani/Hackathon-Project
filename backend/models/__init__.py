from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()
C, I, S = db.Column, db.Integer, db.String


def pk():
    return C(I, primary_key=True)


def owner():
    return C(I, db.ForeignKey("user.id"), nullable=False, index=True)


class User(db.Model):
    id = pk()
    alias = C(S, unique=True, nullable=False)
    password = C(S, nullable=False)
    verified = C(db.Boolean, default=False)


class Identity(db.Model):
    id = pk()
    uid = owner()
    payload = C(db.LargeBinary, nullable=False)


class Session(db.Model):
    id = pk()
    uid = owner()
    digest = C(S, unique=True)
    csrf = C(S)
    expires = C(I)


class VerificationCode(db.Model):
    id = pk()
    uid = owner()
    channel = C(S)
    digest = C(S)
    expires = C(I)


class Consent(db.Model):
    id = pk()
    uid = owner()
    fields = C(S)
    expires = C(I)
    revoked = C(db.Boolean, default=False)


class SharingToken(db.Model):
    id = pk()
    consent = C(I, db.ForeignKey("consent.id"))
    digest = C(S, unique=True)


class Guardian(db.Model):
    id = pk()
    uid = owner()
    helper = C(I, db.ForeignKey("user.id"))


class AuditLog(db.Model):
    id = pk()
    uid = owner()
    event = C(S)
    timestamp = C(I)
    alert = C(db.Boolean, default=False)
