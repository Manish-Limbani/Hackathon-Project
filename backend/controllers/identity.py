import json
import re
from flask import abort
import secrets
from datetime import date
from ..models import Identity, db


def issue(user, profile, root, cipher):
    if isinstance(profile, int):
        record = json.loads((root / "sample-data/demo.json").read_text())[profile]
    else:
        record = {}
        for key, limit in (("name",60),("address",120),("city",50),("state",50),("pin",6),("gender",20),("born",10)):
            field = profile.get(key)
            if not isinstance(field,str) or not 1 <= len(field.strip()) <= limit or re.search(r"[<>\x00-\x1f]",field):
                abort(400)
            if key in ("name","city","state") and (not any(c.isalpha() for c in field) or any(c.isnumeric() for c in field)):
                abort(400)
            if key=="address" and sum(c.isnumeric() for c in field)>6:
                abort(400)
            record[key]=field.strip()
        try:
            born=date.fromisoformat(record["born"])
        except ValueError:
            abort(400)
        if not date(1900,1,1)<=born<=date.today() or record["gender"] not in ("Female","Male","Other","Undisclosed") or not re.fullmatch("[1-9][0-9]{5}",record["pin"]):
            abort(400)
    record["number"] = "DEMO-" + secrets.token_hex(6).upper()
    db.session.add(
        Identity(uid=user.id, payload=cipher.encrypt(json.dumps(record).encode()))
    )


def claims(uid, cipher):
    record = json.loads(cipher.decrypt(Identity.query.filter_by(uid=uid).one().payload))
    born = date.fromisoformat(record["born"])
    today = date.today()
    record["adult"] = (
        today.year - born.year - ((today.month, today.day) < (born.month, born.day))
    ) >= 18
    record["number"] = "DEMO •••• " + record["number"][-4:]
    return record
