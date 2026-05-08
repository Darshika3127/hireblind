import io
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
import fitz # PyMuPDF
import json
import uuid

from database import get_db
import schemas
import models
from services.auth import require_role
from services.anonymizer import strip_pii
from services.bias_detector import detect_bias
from services.scorer import calculate_score

router = APIRouter(prefix="/upload", tags=["upload"])

def extract_text_from_pdf(file_content: bytes) -> str:
    try:
        doc = fitz.open(stream=file_content, filetype="pdf")
        text = ""
        for page in doc:
            text += page.get_text()
        return text
    except Exception:
        return ""

try:
    import docx
except ImportError:
    docx = None

def extract_text_from_docx(file_content: bytes) -> str:
    if docx is None:
        raise HTTPException(
            status_code=500,
            detail="DOCX support is not installed. Run: pip install python-docx",
        )
    try:
        doc = docx.Document(io.BytesIO(file_content))
        return "\n".join([para.text for para in doc.paragraphs])
    except HTTPException:
        raise
    except Exception:
        return ""

@router.post("/resume/{job_id}")
async def upload_resume(
    job_id: int, 
    file: UploadFile = File(...), 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(require_role(["recruiter"]))
):
    filename_lower = file.filename.lower()
    if not (filename_lower.endswith('.pdf') or filename_lower.endswith('.docx')):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported currently.")
        
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
        
    content = await file.read()
    if filename_lower.endswith('.pdf'):
        raw_text = extract_text_from_pdf(content)
    else:
        raw_text = extract_text_from_docx(content)
        
    if not raw_text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from file")
        
    # Anonymise
    anonymised_text, removed_pii_list, real_name = strip_pii(raw_text)
    
    # Audit Log
    if removed_pii_list:
        audit = models.AuditLog(
            action_type="PII_REMOVAL",
            details=json.dumps(removed_pii_list),
            user_id=current_user.id
        )
        db.add(audit)
        
    # Score
    score, explainability_tags, confidence_score = calculate_score(job.description, anonymised_text)
    bias_score, bias_details = detect_bias(raw_text)
    if bias_details:
        explainability = json.loads(explainability_tags)
        explainability.append(f"Resume bias signal: {int(bias_score)}%")
        explainability_tags = json.dumps(explainability)
    
    candidate = models.Candidate(
        job_id=job.id,
        anonymous_code=f"Candidate {str(uuid.uuid4())[:6].upper()}",
        anonymised_text=anonymised_text,
        original_text=raw_text,
        real_name=real_name,
        score=score,
        confidence_score=confidence_score,
        bias_score=int(bias_score),
        explainability_tags=explainability_tags,
        revealed=False
    )
    db.add(candidate)
    db.commit()
    db.refresh(candidate)
    
    return {"message": "Success", "candidate_id": candidate.id}

@router.get("/candidates/{job_id}", response_model=list[schemas.CandidateOut])
def get_candidates(job_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(require_role(["recruiter"]))):
    candidates = db.query(models.Candidate).filter(models.Candidate.job_id == job_id).order_by(models.Candidate.score.desc()).all()
    res = []
    for c in candidates:
        if not c.revealed:
            c.real_name = None
        res.append(c)
    return res

@router.post("/candidates/{candidate_id}/reveal")
def reveal_candidate(candidate_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(require_role(["recruiter"]))):
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
        
    candidate.revealed = True
    
    audit = models.AuditLog(
        action_type="REVEAL_IDENTITY",
        details=json.dumps({"candidate_id": candidate.id, "anonymous_code": candidate.anonymous_code}),
        user_id=current_user.id
    )
    db.add(audit)
    db.commit()
    db.refresh(candidate)
    
    return {"real_name": candidate.real_name}

@router.post("/candidates/{candidate_id}/override")
def override_ranking(
    candidate_id: int, 
    reason: str = Form(...),
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(require_role(["recruiter"]))
):
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
        
    audit = models.AuditLog(
        action_type="RANK_OVERRIDE",
        details=json.dumps({"candidate_id": candidate.id, "anonymous_code": candidate.anonymous_code, "reason": reason}),
        user_id=current_user.id
    )
    db.add(audit)
    db.commit()
    return {"message": "Override logged successfully"}

@router.get("/audit_logs", response_model=list[schemas.AuditLogOut])
def get_audit_logs(db: Session = Depends(get_db), current_user: models.User = Depends(require_role(["admin", "recruiter"]))):
    logs = db.query(models.AuditLog).order_by(models.AuditLog.timestamp.desc()).all()
    return logs

@router.post("/session/end/{job_id}")
def end_session(job_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(require_role(["recruiter", "admin"]))):
    candidates = db.query(models.Candidate).filter(models.Candidate.job_id == job_id).all()
    for c in candidates:
        c.real_name = None
        c.real_contact = None
        c.original_text = None
        c.session_ended = True
        
    audit = models.AuditLog(
        action_type="SESSION_ENDED_PII_PURGED",
        details=json.dumps({"job_id": job_id, "message": "All PII successfully purged from database."}),
        user_id=current_user.id
    )
    db.add(audit)
    db.commit()
    
    return {"message": "Session ended successfully. All PII purged."}
