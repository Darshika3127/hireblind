import re
import math


def strip_pii(text: str) -> tuple[str, list, str]:
    removed = []

    email_pattern = r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'
    for match in re.finditer(email_pattern, text):
        removed.append({"type": "EMAIL", "value": match.group(0)})
    text = re.sub(email_pattern, '[EMAIL REMOVED]', text)

    phone_pattern = r'\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}'
    for match in re.finditer(phone_pattern, text):
        removed.append({"type": "PHONE", "value": match.group(0)})
    text = re.sub(phone_pattern, '[PHONE REMOVED]', text)

    url_pattern = r'https?://[^\s]+'
    for match in re.finditer(url_pattern, text):
        removed.append({"type": "URL", "value": match.group(0)})
    text = re.sub(url_pattern, '[URL REMOVED]', text)

    date_pattern = r'\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{4}[/-]\d{1,2}[/-]\d{1,2}\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? \d{4}\b'
    for match in re.finditer(date_pattern, text, re.IGNORECASE):
        removed.append({"type": "DATE", "value": match.group(0)})
    text = re.sub(date_pattern, '[DATE REMOVED]', text, flags=re.IGNORECASE)

    money_pattern = r'\$\d+(?:,\d{3})*(?:\.\d{2})?|\d+(?:,\d{3})*(?:\.\d{2})?\s*(?:dollars?|USD|EUR|GBP|salary|pay|compensation)'
    for match in re.finditer(money_pattern, text, re.IGNORECASE):
        removed.append({"type": "MONEY", "value": match.group(0)})
    text = re.sub(money_pattern, '[MONEY REMOVED]', text, flags=re.IGNORECASE)

    name_pattern = r'\b([A-Z][a-z]+\s[A-Z][a-z]+)\b'
    person_names = []
    new_text = text
    for match in re.finditer(name_pattern, text):
        person_names.append(match.group(0))
        removed.append({"type": "NAME", "value": match.group(0)})
        new_text = new_text.replace(match.group(0), '[NAME REMOVED]')

    real_name_guess = person_names[-1] if person_names else "Unknown Candidate"
    return new_text, removed, real_name_guess
