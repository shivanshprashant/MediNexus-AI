from typing import Optional, List
from schemas.health import HealthAssessment

EMERGENCY_TRIGGERS = [
    # English
    "unconscious",
    "unresponsive",
    "not responding",
    "isn't responding",
    "isnt responding",
    "passed out",
    "fainted",
    "stopped breathing",
    "not breathing",
    "cannot breathe",
    "can't breathe",
    "difficulty breathing",
    "cardiac arrest",
    "heart attack",
    "severe bleeding",
    "bleeding heavily",
    "anaphylaxis",
    "seizure",
    "stroke",
    "collapsed",
    # Trauma & Violence
    "shot",
    "gunshot",
    "stabbed",
    "stabbing",
    "bullet",
    "accident",
    "fracture",
    "broken bone",
    # Toxic Ingestion & Poisoning
    "drank floor cleaner",
    "drank cleaner",
    "drank bleach",
    "drank phenyl",
    "drank poison",
    "drank venom",
    "drank pesticide",
    "drank acid",
    "drank chemical",
    "drank liquid from under the sink",
    "toddler drank",
    "child drank",
    "baby drank",
    "infant drank",
    "swallowed cleaner",
    "swallowed bleach",
    "swallowed poison",
    "swallowed battery",
    "button battery",
    "toxic ingestion",
    "floor cleaner",
    "venomous floor cleaner",
    "venemous floor cleaner",
    "venomous liquid",
    "venemous liquid",
    "snake bite",
    "snakebite",
    "scorpion bite",
    "scorpion sting",
    "scorpian bite",
    "scorpian sting",
    "scorpion",
    "scorpian",
    "snake",
    "bitten",
    "bite",
    "bitten by a snake",
    "bichhu ne kaat liya",
    "saanp ne kaat liya",
    "zeher pee liya",
    "phenyl pee liya",
    # Surgical Abdomen
    "appendicitis",
    "appendix",
    "testicular torsion",
    "burst appendix",

    # Hindi (Devanagari script)
    "à¤¬à¥‡à¤¹à¥‹à¤¶",
    "à¤¹à¥‹à¤¶ à¤®à¥‡à¤‚ à¤¨à¤¹à¥€à¤‚",
    "à¤¹à¥‹à¤¶ à¤¨à¤¹à¥€à¤‚",
    "à¤¸à¤¾à¤‚à¤¸ à¤²à¥‡à¤¨à¥‡ à¤®à¥‡à¤‚ à¤¬à¤¹à¥à¤¤ à¤¦à¤¿à¤•à¥à¤•à¤¤",
    "à¤¸à¤¾à¤‚à¤¸ à¤²à¥‡à¤¨à¥‡ à¤®à¥‡à¤‚ à¤¦à¤¿à¤•à¥à¤•à¤¤",
    "à¤¸à¤¾à¤‚à¤¸ à¤¨à¤¹à¥€à¤‚ à¤† à¤°à¤¹à¥€",
    "à¤¸à¤¾à¤‚à¤¸ à¤¨à¤¹à¥€à¤‚ à¤²à¥‡ à¤°à¤¹à¥‡",
    "à¤¸à¥€à¤¨à¥‡ à¤®à¥‡à¤‚ à¤¬à¤¹à¥à¤¤ à¤¤à¥‡à¤œ à¤¦à¤°à¥à¤¦",
    "à¤¸à¥€à¤¨à¥‡ à¤®à¥‡à¤‚ à¤¤à¥‡à¤œ à¤¦à¤°à¥à¤¦",
    "à¤¦à¤¿à¤² à¤•à¤¾ à¤¦à¥Œà¤°à¤¾",
    "à¤–à¥‚à¤¨ à¤¬à¤¹ à¤°à¤¹à¤¾",

    # Hinglish (Roman Hindi)
    "unconscious hain",
    "unconscious hai",
    "is unconscious",
    "hosh mein nahi",
    "hosh me nahi",
    "saans lene mein problem",
    "saans lene mein dikkat",
    "saans nahi aa rahi",
    "chest mein bahut pain",
    "chest mein severe pain",
    "heart attack aaya",

    # Bengali
    "à¦œà§à¦žà¦¾à¦¨ à¦¹à¦¾à¦°à¦¿à¦¯à¦¼à§‡",
    "à¦…à¦œà§à¦žà¦¾à¦¨",
    "à¦¶à§à¦¬à¦¾à¦¸à¦•à¦·à§à¦Ÿ",

    # Tamil
    "à®šà¯à®¯à®¨à®¿à®©à¯ˆà®µà®¿à®©à¯à®±à®¿",
    "à®®à®¯à®•à¯à®•à®®à¯",

    # Telugu
    "à°¸à±à°ªà±ƒà°¹ à°¤à°ªà±à°ªà°¿",
    "à°¶à±à°µà°¾à°¸ à°¤à±€à°¸à±à°•à±‹à°²à±‡à°•à°ªà±‹à°¤à±à°¨à±à°¨à°¾à°°à±",
]


def get_emergency_guidance(text: str) -> List[str]:
    lowered = text.lower()
    if any(k in lowered for k in ["unconscious", "unresponsive", "not responding", "isn't responding", "isnt responding", "passed out", "fainted"]):
        return [
            "Contact local emergency services immediately.",
            "Do not leave the person alone.",
            "Check whether the person is breathing normally if safe to do so.",
            "If the person is not breathing normally and you know CPR, follow dispatcher instructions.",
            "Do not give food, drink, or medication to an unconscious person."
        ]
    elif any(k in lowered for k in ["breathing", "breathe"]):
        return [
            "Seek emergency medical help immediately.",
            "Keep the person in a position that helps them breathe, if conscious and able to do so.",
            "Loosen tight clothing around the neck and chest.",
            "Do not delay emergency care."
        ]
    elif any(k in lowered for k in ["bleeding", "blood"]):
        return [
            "Seek emergency medical help immediately.",
            "Apply firm direct pressure with clean material.",
            "Keep the affected area elevated if possible.",
            "Keep the person lying down and warm."
        ]
    elif any(k in lowered for k in ["cleaner", "phenyl", "poison", "bleach", "acid", "pesticide", "drank", "swallowed", "zeher", "battery"]):
        return [
            "Seek urgent professional emergency care immediately.",
            "CRITICAL: Do NOT induce vomiting, and do NOT give milk, salt water, or home remedies.",
            "Preserve product packaging or container for toxicological identification by medical responders.",
            "Check that patient is breathing and responsive."
        ]
    elif any(k in lowered for k in ["appendix", "appendicitis"]):
        return [
            "Proceed immediately to an Emergency Department with surgical facilities.",
            "CRITICAL: Strict NPO â€” do NOT give food, water, or liquids in case urgent surgery is required.",
            "Do NOT apply heating pads or warm compresses to the abdomen.",
            "Do NOT take laxatives, pain medicine, or enemas without physician instruction."
        ]
    return [
        "Contact local emergency services immediately.",
        "Do not leave the patient unattended.",
        "Remain calm and monitor vitals until professional help arrives."
    ]


import re

def detect_current_critical_emergency(text: str) -> bool:
    if not text:
        return False
    lower_text = text.lower()
    
    # 1. Negation/Hypothetical/Past filters - if matched, likely NOT a current emergency
    if re.search(r"what should i do if|what is a|read an article about|years ago|last year|yesterday|a week ago|do not have|not having|worried that i might|hypothetically|not (a|an) emergency", lower_text):
        return False
        
    # 2. Critical Emergency Patterns
    if re.search(r"(not able to|can't|cannot|struggling to|difficulty) breathe|breath|choking|gasping for air|can't get enough air|struggling for air|short of breath|catch my breath", lower_text):
        return True
    if re.search(r"shot|gunshot|bullet|stabbed", lower_text):
        return True
    if re.search(r"snake|bitten by a snake|snake bit me", lower_text):
        return True
    if re.search(r"unconscious|unconsious|unconcious|passed out|unresponsive|fainted", lower_text):
        return True
    if re.search(r"severe chest pain|heart attack|crushing chest pain", lower_text):
        return True
    if re.search(r"bleeding heavily|bleeding won't stop|severe uncontrolled bleeding|major traumatic injury", lower_text):
        return True

    return False

def prescreen_emergency(text: str) -> Optional[HealthAssessment]:
    if not text:
        return None
    if detect_current_critical_emergency(text):
        guidance = get_emergency_guidance(text.lower())
        return HealthAssessment(
            severity="EMERGENCY",
            emergency=True,
            department="Emergency Medicine",
            next_step="EMERGENCY",
            consultation_mode="NONE",
            recommended_action="Contact local emergency services and seek immediate professional medical care.",
            reason="Emergency pre-screening interceptor detected critical indicator. Immediate medical evaluation required.",
            immediate_guidance=guidance,
            level="Emergency",
            rec="Contact local emergency services and seek immediate professional medical care."
        )
    return None

def validate_emergency_assessment(
    assessment: HealthAssessment,
    text: str,
    request_id: Optional[str] = None
) -> HealthAssessment:
    if request_id:
        print(f"[{request_id}] SAFETY_LAYER_INPUT:\n{assessment.json()}", flush=True)

    lower_text = text.lower() if text else ""
    critical_emergency = detect_current_critical_emergency(text)

    # 1. EMERGENCY LOCK (Only if the model missed it)
    if critical_emergency and assessment.severity != "EMERGENCY":
        assessment.severity = "EMERGENCY"
        assessment.emergency = True
        if not assessment.reason or "Safety Layer" not in assessment.reason:
            assessment.reason = str(assessment.reason or "") + " [Safety Layer: Upgraded to EMERGENCY due to critical indicator.]"
        if not assessment.immediate_guidance:
            assessment.immediate_guidance = get_emergency_guidance(lower_text)

    # 2. Consistency
    if assessment.severity == "EMERGENCY":
        assessment.emergency = True
    elif assessment.severity in ["HIGH", "MODERATE", "LOW"]:
        assessment.emergency = False

    if assessment.emergency and not assessment.immediate_guidance:
        assessment.immediate_guidance = [
            "Contact local emergency services immediately.",
            "Do not leave the patient unattended.",
            "Seek immediate professional medical care."
        ]

    # Filter invalid guidance (burns vs eyes)
    filtered_guidance = []
    is_eye = assessment.anatomical_context and any("eye" in ctx.lower() for ctx in assessment.anatomical_context)
    is_burn = assessment.event_type and "burn" in assessment.event_type.lower()
    has_thermal_exposure = assessment.explicit_exposures and any("hot" in exp.lower() or "fire" in exp.lower() or "boiling" in exp.lower() or "thermal" in exp.lower() for exp in assessment.explicit_exposures)

    for step in (assessment.immediate_guidance or []):
        step_lower = step.lower()
        if not is_burn and not has_thermal_exposure:
            if any(term in step_lower for term in ["blister", "cling film", "butter", "burn dressing", "cool the burn"]):
                continue
        filtered_guidance.append(step)

    assessment.immediate_guidance = filtered_guidance

    if request_id:
        print(f"[{request_id}] SAFETY_LAYER_OUTPUT:\n{assessment.json()}", flush=True)

    return assessment


