from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import schemas
import models
from services.auth import require_role
from services.bias_detector import detect_bias, get_bias_recommendations
import json
from typing import List

router = APIRouter(prefix="/jobs", tags=["jobs"])

@router.post("/", response_model=schemas.JobOut)
def create_job(job: schemas.JobCreate, db: Session = Depends(get_db), current_user: models.User = Depends(require_role(["admin"]))):
    # Calculate bias in job description
    bias_score, bias_details = detect_bias(job.description)
    
    new_job = models.Job(
        title=job.title, 
        description=job.description,
        bias_score=int(bias_score),
        bias_details=json.dumps(bias_details)
    )
    db.add(new_job)
    db.commit()
    db.refresh(new_job)
    return new_job

@router.get("/", response_model=List[schemas.JobOut])
def get_jobs(db: Session = Depends(get_db), current_user: models.User = Depends(require_role(["admin", "recruiter"]))):
    jobs = db.query(models.Job).all()
    return jobs

@router.post("/check-bias")
def check_bias(bias_check: schemas.BiasCheck, current_user: models.User = Depends(require_role(["admin", "recruiter"]))):
    bias_score, bias_details = detect_bias(bias_check.text)
    recommendations = get_bias_recommendations(bias_details)
    
    return {
        "bias_score": bias_score,
        "bias_details": bias_details,
        "recommendations": recommendations
    }
