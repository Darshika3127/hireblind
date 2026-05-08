from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base, ensure_sqlite_schema
from routers import auth, jobs, upload
import models

# Ensure schema is up to date for existing SQLite db, then create any missing tables.
ensure_sqlite_schema()
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="HireBlind API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(jobs.router)
app.include_router(upload.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to HireBlind API"}
