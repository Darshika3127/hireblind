from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import json

import re

def calculate_score(job_description: str, resume_text: str) -> tuple[int, str, int]:
    if not job_description or not resume_text:
        return 0, json.dumps([]), 0
        
    try:
        # Extract years of experience
        exp_pattern = r'(\d{1,2})\+?\s*(?:years|yrs)\s*(?:of)?\s*(?:experience)?'
        job_exp_matches = re.findall(exp_pattern, job_description.lower())
        resume_exp_matches = re.findall(exp_pattern, resume_text.lower())
        
        target_exp = max([int(m) for m in job_exp_matches]) if job_exp_matches else 0
        candidate_exp = max([int(m) for m in resume_exp_matches]) if resume_exp_matches else 0
        
        tfidf = TfidfVectorizer(stop_words='english')
        tfidf_matrix = tfidf.fit_transform([job_description, resume_text])
        similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
        score = int(similarity * 100)
        
        # Add experience gap to score modifier
        if target_exp > 0 and candidate_exp >= target_exp:
            score += 15
        elif target_exp > 0 and candidate_exp < target_exp:
            score -= (target_exp - candidate_exp) * 5
            
        score = max(0, min(100, score)) # bound to 0-100
        
        # Mock Explainability logic
        feature_names = tfidf.get_feature_names_out()
        job_vec = tfidf_matrix[0].toarray()[0]
        resume_vec = tfidf_matrix[1].toarray()[0]
        
        overlapping_terms = []
        for i, term in enumerate(feature_names):
            if job_vec[i] > 0 and resume_vec[i] > 0:
                overlapping_terms.append((term, resume_vec[i]))
                
        overlapping_terms = sorted(overlapping_terms, key=lambda x: x[1], reverse=True)
        top_terms = [t[0] for t in overlapping_terms[:3]]
        
        tags = []
        if top_terms:
            tags.append(f"Matching skills: {', '.join(top_terms)} ✓")
            
        if candidate_exp > 0:
            tags.append(f"{candidate_exp} years of experience matched ✓")
        
        if score > 70:
            tags.append("High role relevance ✓")
        elif score > 30:
            tags.append("Moderate role relevance ✓")
        else:
            tags.append("Low role relevance")
            
        # Mock confidence score (75 to 98 based on text length + overlapping terms)
        base_confidence = 75
        confidence_score = min(98, base_confidence + len(overlapping_terms) * 2 + (len(resume_text) // 500))
            
        return score, json.dumps(tags), confidence_score
    except Exception as e:
        return 0, json.dumps(["Error calculating score"]), 0
