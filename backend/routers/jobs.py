from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import schemas
import models
from services.auth import require_role

router = APIRouter(prefix="/jobs", tags=["jobs"])

@router.post("/", response_model=schemas.JobOut)
def create_job(job: schemas.JobCreate, db: Session = Depends(get_db), current_user: models.User = Depends(require_role(["admin"]))):
    new_job = models.Job(title=job.title, description=job.description)
    db.add(new_job)
    db.commit()
    db.refresh(new_job)
    return new_job

@router.get("/", response_model=list[schemas.JobOut])
def get_jobs(db: Session = Depends(get_db), current_user: models.User = Depends(require_role(["admin", "recruiter"]))):
    return db.query(models.Job).all()
