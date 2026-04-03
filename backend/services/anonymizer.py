import spacy
import re
import math

try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    pass

def strip_pii(text: str) -> tuple[str, list, str]:
    removed = []
    
    # 1. Regex for Emails
    email_pattern = r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'
    for match in re.finditer(email_pattern, text):
        removed.append({"type": "EMAIL", "value": match.group(0)})
    text = re.sub(email_pattern, '[EMAIL REMOVED]', text)
    
    # 2. Regex for Phones (simple)
    phone_pattern = r'\(?\+?[0-9]{1,3}\)?[\s*-]?[0-9]{3,5}[\s*-]?[0-9]{3,5}'
    for match in re.finditer(phone_pattern, text):
        removed.append({"type": "PHONE", "value": match.group(0)})
    text = re.sub(phone_pattern, '[PHONE REMOVED]', text)
    
    # 3. Regex for Links (LinkedIn, GitHub)
    url_pattern = r'https?://[^\s]+'
    for match in re.finditer(url_pattern, text):
        removed.append({"type": "URL", "value": match.group(0)})
    text = re.sub(url_pattern, '[URL REMOVED]', text)
    
    # Spacy NLP for Names, Locations, Universities
    try:
        doc = nlp(text)
        person_names = []
        univ_count = 1
        
        new_text = text
        for ent in reversed(doc.ents):
            if ent.label_ == "PERSON":
                person_names.append(ent.text)
                removed.append({"type": "NAME", "value": ent.text})
                new_text = new_text[:ent.start_char] + "[NAME REMOVED]" + new_text[ent.end_char:]
            elif ent.label_ == "GPE" or ent.label_ == "LOC":
                removed.append({"type": "LOCATION", "value": ent.text})
                new_text = new_text[:ent.start_char] + "[LOCATION REMOVED]" + new_text[ent.end_char:]
            elif ent.label_ == "ORG" and "university" in ent.text.lower():
                removed.append({"type": "UNIVERSITY", "value": ent.text})
                new_text = new_text[:ent.start_char] + f"[University {chr(64 + univ_count)}]" + new_text[ent.end_char:]
                univ_count += 1
                if univ_count > 26: univ_count = 1
                
        real_name_guess = person_names[-1] if person_names else "Unknown Candidate"
        return new_text, removed, real_name_guess
    except Exception as e:
        return text, removed, "Unknown Candidate"
