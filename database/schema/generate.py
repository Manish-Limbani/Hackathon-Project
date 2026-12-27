"""Run python -m database.schema.generate at project root."""

from pathlib import Path
from sqlalchemy.schema import CreateTable, CreateIndex
from backend.app import create_app, db

with create_app(True).app_context():
    tables = db.metadata.sorted_tables
    statements = [CreateTable(t) for t in tables] + [
        CreateIndex(i) for t in tables for i in t.indexes
    ]
    Path(__file__).with_name("schema.sql").write_text(
        "".join(str(s.compile(db.engine)) + ";\n" for s in statements), encoding="utf8"
    )
