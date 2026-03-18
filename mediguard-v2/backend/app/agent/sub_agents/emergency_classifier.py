CRITICAL_PATTERNS = [
    "chest pain", "heart attack", "can't breathe", "stroke", "seizure",
    "unconscious", "severe bleeding", "anaphylaxis", "overdose", "poisoning",
    "meningitis", "eclampsia", "severe burn", "drowning",
]

def classify_emergency(text: str) -> dict:
    text_lower = text.lower()
    is_emergency = any(p in text_lower for p in CRITICAL_PATTERNS)
    return {
        "is_emergency": is_emergency,
        "risk_level": "critical" if is_emergency else "low",
        "action": "CALL 112 IMMEDIATELY" if is_emergency else "standard",
    }
