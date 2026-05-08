from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class UserBase(BaseModel):
    email: str

class UserCreate(UserBase):
    password: str
    role: str # "admin" or "recruiter"

class UserOut(UserBase):
    id: int
    role: str
    
    class Config:
        from_attributes = True

class JobCreate(BaseModel):
    title: str
    description: str

class JobOut(JobCreate):
    id: int
    created_at: datetime
    bias_score: int = 0
    bias_details: str = "{}"
    
    class Config:
        from_attributes = True

class CandidateOut(BaseModel):
    id: int
    job_id: int
    anonymous_code: str
    score: int
    explainability_tags: str
    revealed: bool
    anonymised_text: str
    real_name: Optional[str] = None
    real_contact: Optional[str] = None
    confidence_score: int = 0
    bias_score: int = 0
    original_text: Optional[str] = None
    
    class Config:
        from_attributes = True

class BiasCheck(BaseModel):
    text: str
    user_id: Optional[int] = None
    
    class Config:
        from_attributes = True

class AuditLogOut(BaseModel):
    id: int
    timestamp: datetime
    action_type: str
    details: str
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
