import re
from typing import Dict, List, Tuple

# Predefined lists of potentially biased terms
GENDER_BIAS_WORDS = [
    'man', 'woman', 'men', 'women', 'male', 'female', 'boy', 'girl', 'guy', 'gal',
    'he', 'she', 'him', 'her', 'his', 'hers', 'himself', 'herself',
    'masculine', 'feminine', 'manly', 'womanly', 'manpower', 'chairman', 'salesman',
    'stewardess', 'actress', 'waitress', 'housewife', 'businessman'
]

AGE_BIAS_WORDS = [
    'young', 'old', 'youth', 'elderly', 'senior', 'junior', 'fresh', 'experienced',
    'millennial', 'boomer', 'gen z', 'gen x', 'baby boomer', 'teenage', 'middle-aged',
    'seasoned', 'veteran', 'newbie', 'rookie', 'green'
]

RACE_ETHNICITY_BIAS_WORDS = [
    'white', 'black', 'asian', 'hispanic', 'latino', 'caucasian', 'african',
    'oriental', 'native american', 'indigenous', 'minority', 'majority',
    'colored', 'person of color', 'poc', 'bipoc'
]

ABILITY_BIAS_WORDS = [
    'disabled', 'handicapped', 'wheelchair', 'deaf', 'blind', 'crippled',
    'retarded', 'special needs', 'differently abled', 'physically challenged'
]

RELIGION_BIAS_WORDS = [
    'christian', 'muslim', 'jewish', 'hindu', 'buddhist', 'atheist', 'agnostic',
    'religious', 'spiritual', 'faith', 'god', 'allah', 'jesus', 'muhammad'
]

SEXUAL_ORIENTATION_BIAS_WORDS = [
    'gay', 'lesbian', 'bisexual', 'homosexual', 'straight', 'queer', 'lgbt',
    'lgbtq', 'transgender', 'non-binary', 'asexual'
]

def detect_bias(text: str) -> Tuple[float, Dict[str, List[str]]]:
    """
    Detect potential bias in text using keyword matching.
    Returns: (bias_score, bias_details)
    bias_score: 0-100, higher means more biased
    bias_details: dict with categories and found terms
    """
    if not text:
        return 0.0, {}

    text_lower = text.lower()
    bias_details = {}
    total_bias_words = 0

    # Check each category
    categories = {
        'gender': GENDER_BIAS_WORDS,
        'age': AGE_BIAS_WORDS,
        'race_ethnicity': RACE_ETHNICITY_BIAS_WORDS,
        'ability': ABILITY_BIAS_WORDS,
        'religion': RELIGION_BIAS_WORDS,
        'sexual_orientation': SEXUAL_ORIENTATION_BIAS_WORDS
    }

    for category, words in categories.items():
        found_words = []
        for word in words:
            if re.search(r'\b' + re.escape(word) + r'\b', text_lower):
                found_words.append(word)
                total_bias_words += 1

        if found_words:
            bias_details[category] = found_words

    # Calculate bias score based on density of biased words
    word_count = len(text.split())
    if word_count == 0:
        bias_score = 0.0
    else:
        # Normalize to 0-100 scale, with diminishing returns
        density = total_bias_words / word_count
        bias_score = min(100.0, density * 500)  # Adjust multiplier as needed

    return bias_score, bias_details

def get_bias_recommendations(bias_details: Dict[str, List[str]]) -> List[str]:
    """
    Provide recommendations based on detected bias
    """
    recommendations = []

    if 'gender' in bias_details:
        recommendations.append("Consider using gender-neutral language to avoid unconscious bias")

    if 'age' in bias_details:
        recommendations.append("Age-related terms may limit diverse applicant pools")

    if 'race_ethnicity' in bias_details:
        recommendations.append("Racial/ethnic references may indicate bias in job requirements")

    if 'ability' in bias_details:
        recommendations.append("Ensure requirements don't unnecessarily exclude people with disabilities")
    
    if 'religion' in bias_details:
        recommendations.append("Religious references may alienate candidates of different faiths")
    
    if 'sexual_orientation' in bias_details:
        recommendations.append("Sexual orientation references may indicate discriminatory preferences")
    return recommendations