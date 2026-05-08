import json
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def extract_skills(text: str) -> set:
    """Extract potential skills using lightweight heuristics."""
    if not text:
        return set()

    words = re.findall(r"\b[a-zA-Z]{3,}\b", text.lower())
    filtered = {word for word in words if len(word) > 2}
    return filtered


def calculate_score(job_description: str, resume_text: str) -> tuple[int, str, int]:
    if not job_description or not resume_text:
        return 0, json.dumps([]), 0

    try:
        exp_pattern = r"(\d{1,2})\+?\s*(?:years|yrs)\s*(?:of)?\s*(?:experience)?"
        job_exp_matches = re.findall(exp_pattern, job_description.lower())
        resume_exp_matches = re.findall(exp_pattern, resume_text.lower())

        target_exp = max([int(m) for m in job_exp_matches]) if job_exp_matches else 0
        candidate_exp = max([int(m) for m in resume_exp_matches]) if resume_exp_matches else 0

        tfidf = TfidfVectorizer(stop_words="english")
        tfidf_matrix = tfidf.fit_transform([job_description, resume_text])
        semantic_score = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0] * 100

        job_skills = extract_skills(job_description)
        resume_skills = extract_skills(resume_text)
        skill_overlap = job_skills.intersection(resume_skills)
        skill_match_ratio = len(skill_overlap) / len(job_skills) if job_skills else 0
        skill_score = skill_match_ratio * 100

        score = int(0.6 * semantic_score + 0.4 * skill_score)

        if target_exp > 0 and candidate_exp >= target_exp:
            score += 15
        elif target_exp > 0 and candidate_exp < target_exp:
            score -= (target_exp - candidate_exp) * 5

        score = max(0, min(100, score))

        tags = []
        if skill_overlap:
            tags.append(f"Skill matches: {', '.join(list(skill_overlap)[:3])} ✓")
        if candidate_exp > 0:
            tags.append(f"{candidate_exp} years of experience matched ✓")
        if score > 70:
            tags.append("High role relevance ✓")
        elif score > 30:
            tags.append("Moderate role relevance ✓")
        else:
            tags.append("Low role relevance")

        base_confidence = 75
        confidence_score = min(98, base_confidence + len(skill_overlap) * 3 + (len(resume_text) // 500))

        return score, json.dumps(tags), confidence_score
    except Exception:
        return 0, json.dumps(["Error calculating score"]), 0
