import spacy
import re
import math

try:
    nlp = spacy.load("en_core_web_trf")  # Use transformers-based model for better accuracy
except OSError:
    try:
        nlp = spacy.load("en_core_web_sm")
    except OSError:
        nlp = None

def strip_pii(text: str) -> tuple[str, list, str]:
    removed = []
    
    # 1. Regex for Emails
    email_pattern = r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'
    for match in re.finditer(email_pattern, text):
        removed.append({"type": "EMAIL", "value": match.group(0)})
    text = re.sub(email_pattern, '[EMAIL REMOVED]', text)
    
    # 2. Regex for Phones (improved)
    phone_pattern = r'\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}'
    for match in re.finditer(phone_pattern, text):
        removed.append({"type": "PHONE", "value": match.group(0)})
    text = re.sub(phone_pattern, '[PHONE REMOVED]', text)
    
    # 3. Regex for Links
    url_pattern = r'https?://[^\s]+'
    for match in re.finditer(url_pattern, text):
        removed.append({"type": "URL", "value": match.group(0)})
    text = re.sub(url_pattern, '[URL REMOVED]', text)
    
    # 4. Regex for Dates (improved)
    date_pattern = r'\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{4}[/-]\d{1,2}[/-]\d{1,2}\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? \d{4}\b'
    for match in re.finditer(date_pattern, text, re.IGNORECASE):
        removed.append({"type": "DATE", "value": match.group(0)})
    text = re.sub(date_pattern, '[DATE REMOVED]', text, flags=re.IGNORECASE)
    
    # 5. Regex for Money/Salary
    money_pattern = r'\$\d+(?:,\d{3})*(?:\.\d{2})?|\d+(?:,\d{3})*(?:\.\d{2})?\s*(?:dollars?|USD|EUR|GBP|salary|pay|compensation)'
    for match in re.finditer(money_pattern, text, re.IGNORECASE):
        removed.append({"type": "MONEY", "value": match.group(0)})
    text = re.sub(money_pattern, '[MONEY REMOVED]', text, flags=re.IGNORECASE)
    
    # Spacy NLP for Names, Locations, Universities, Organizations
    if nlp:
        doc = nlp(text)
        person_names = []
        univ_count = 1
        org_count = 1
        
        new_text = text
        for ent in reversed(doc.ents):
            if ent.label_ == "PERSON":
                person_names.append(ent.text)
                removed.append({"type": "NAME", "value": ent.text})
                new_text = new_text[:ent.start_char] + "[NAME REMOVED]" + new_text[ent.end_char:]
            elif ent.label_ in ["GPE", "LOC"]:
                removed.append({"type": "LOCATION", "value": ent.text})
                new_text = new_text[:ent.start_char] + "[LOCATION REMOVED]" + new_text[ent.end_char:]
            elif ent.label_ == "ORG":
                if "university" in ent.text.lower() or "college" in ent.text.lower():
                    removed.append({"type": "UNIVERSITY", "value": ent.text})
                    new_text = new_text[:ent.start_char] + f"[University {chr(64 + univ_count)}]" + new_text[ent.end_char:]
                    univ_count += 1
                    if univ_count > 26: univ_count = 1
                else:
                    removed.append({"type": "ORGANIZATION", "value": ent.text})
                    new_text = new_text[:ent.start_char] + f"[Organization {chr(64 + org_count)}]" + new_text[ent.end_char:]
                    org_count += 1
                    if org_count > 26: org_count = 1
            elif ent.label_ == "MONEY":
                # Already handled by regex, but if missed
                if "[MONEY REMOVED]" not in new_text[ent.start_char:ent.end_char]:
                    removed.append({"type": "MONEY", "value": ent.text})
                    new_text = new_text[:ent.start_char] + "[MONEY REMOVED]" + new_text[ent.end_char:]
            elif ent.label_ == "LAW":
                removed.append({"type": "LAW", "value": ent.text})
                new_text = new_text[:ent.start_char] + "[LAW REMOVED]" + new_text[ent.end_char:]
            elif ent.label_ == "NORP":  # Nationalities, religious or political groups
                removed.append({"type": "GROUP", "value": ent.text})
                new_text = new_text[:ent.start_char] + "[GROUP REMOVED]" + new_text[ent.end_char:]
                    
        real_name_guess = person_names[-1] if person_names else "Unknown Candidate"
        return new_text, removed, real_name_guess
    else:
        return text, removed, "Unknown Candidate"
