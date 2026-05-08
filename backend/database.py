import os
import sqlite3
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base
from sqlalchemy.orm import sessionmaker

DB_FILE_PATH = Path(__file__).resolve().parent / "hireblind.db"
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_FILE_PATH}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def ensure_sqlite_schema():
    if not os.path.exists(DB_FILE_PATH):
        return

    conn = sqlite3.connect(DB_FILE_PATH)
    cursor = conn.cursor()

    def add_missing_columns(table_name, columns):
        cursor.execute(f"PRAGMA table_info({table_name})")
        existing_columns = {row[1] for row in cursor.fetchall()}
        for column_name, ddl in columns.items():
            if column_name not in existing_columns:
                cursor.execute(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {ddl}")

    add_missing_columns("jobs", {
        "bias_score": "INTEGER DEFAULT 0",
        "bias_details": "TEXT DEFAULT '{}'",
    })
    add_missing_columns("candidates", {
        "confidence_score": "INTEGER DEFAULT 0",
        "bias_score": "INTEGER DEFAULT 0",
        "original_text": "TEXT",
        "session_ended": "BOOLEAN DEFAULT 0",
    })

    conn.commit()
    conn.close()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
