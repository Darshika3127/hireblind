import datetime
from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Text, DateTime
from sqlalchemy.orm import relationship
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(String) # "admin" or "recruiter"
    
class Job(Base):
    __tablename__ = "jobs"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    bias_score = Column(Integer, default=0)  # 0-100 bias rating
    bias_details = Column(Text, default="{}")  # JSON string of bias categories and terms
    candidates = relationship("Candidate", back_populates="job", cascade="all, delete-orphan")

class Candidate(Base):
    __tablename__ = "candidates"
    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id"))
    anonymous_code = Column(String, index=True) # e.g. "Candidate A"
    anonymised_text = Column(Text) # Cleaned resume body
    real_name = Column(String, nullable=True) # Kept only until session ends
    real_contact = Column(String, nullable=True)
    score = Column(Integer, default=0)
    confidence_score = Column(Integer, default=0)
    bias_score = Column(Integer, default=0)
    original_text = Column(Text, nullable=True)
    explainability_tags = Column(Text, default="[]") # JSON list
    revealed = Column(Boolean, default=False)
    session_ended = Column(Boolean, default=False)
    
    job = relationship("Job", back_populates="candidates")

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    action_type = Column(String) # e.g., "PII_REMOVAL", "RANK_OVERRIDE", "REVEAL_IDENTITY"
    details = Column(Text) # JSON string
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
