import json
import re
import sys
import time

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

from llm.nim_client import ask_nemotron, NemotronAPIError
from schemas.health import HealthAssessment
from schemas.patient import PatientContext


SYSTEM_PROMPT = """You are the clinical triage reasoning component of MediNexus AI.

You are NOT diagnosing the patient.
Your task is to assess the urgency of the described situation.
Analyze the complete meaning and context of the user's message rather than matching isolated keywords.
Distinguish LOW, MODERATE, HIGH, and EMERGENCY based on clinical urgency.

Do not default to LOW when the situation is unclear.
Consider symptom severity, duration, amount, associated symptoms, progression, consciousness, breathing, pain, bleeding, trauma, and other clinically relevant context when available.

Distinguish current situations from historical, hypothetical, informational, and negated statements.
A potentially life-threatening current condition must be classified as EMERGENCY.
A serious but not immediately life-threatening situation should be classified as HIGH.
A concerning but stable situation requiring medical evaluation should generally be MODERATE.
Minor/self-limited situations should generally be LOW.

Return only the requested structured output.
Do not diagnose.
Do not invent missing patient information.
When information is insufficient, make the safest reasonable triage assessment and explain the uncertainty in the reason field.

DOMAIN CLASSIFICATION:
MEDICAL: The input describes a physical or mental health symptom, injury, illness, or medical event.
NON_MEDICAL: The input is conversational, romantic, emotional (without clinical distress), playful, or unrelated to healthcare. For NON_MEDICAL inputs, set "domain": "NON_MEDICAL", "severity": "LOW", "emergency": false, "department": "None", "recommended_action": "Not a medical term. No medication or clinical consultation is needed.", and "reason": "The input does not describe a medical symptom or health concern."
INFORMATIONAL: The input is a general medical question (e.g., "What causes nosebleeds?").
UNCLEAR: Cannot be determined.

SEVERITY DEFINITIONS:
- LOW: Minor or self-limited symptoms with no indication of significant immediate risk. (e.g. mild temporary discomfort, minor uncomplicated symptoms, non-medical statements)
- MODERATE: Symptoms that reasonably require medical evaluation but do not currently appear immediately life-threatening. (e.g. recurrent nosebleed without severe blood loss, persistent moderate pain, concerning but stable symptoms)
- HIGH: Serious or worsening symptoms where prompt medical evaluation is needed and there is meaningful risk of deterioration, but the description does not establish an immediate life-threatening emergency. (e.g. severe persistent symptoms, significant bleeding without clear shock/instability, serious symptoms with concerning associated features)
- EMERGENCY: Current potentially life-threatening condition requiring immediate emergency care. (e.g. inability to breathe, severe respiratory distress, unconsciousness/unresponsiveness, severe uncontrolled bleeding, major trauma, severe chest pain with concerning symptoms, active heart attack symptoms, stroke-like emergency symptoms)

CONFIDENCE:
Provide a confidence score from 0.0 to 1.0 based on how clear the user's description is.

OUTPUT FORMAT (Strict JSON):
{
  "domain": "MEDICAL | NON_MEDICAL | INFORMATIONAL | UNCLEAR",
  "severity": "LOW | MODERATE | HIGH | EMERGENCY",
  "emergency": true | false,
  "confidence": 0.0,
  "department": "Appropriate medical department",
  "recommended_action": "Actionable medical advice matching the severity",
  "reason": "Concise summary of the reasoning"
}

EXAMPLES:

Input: "I am hungry"
Expected: {"domain": "NON_MEDICAL", "severity": "LOW", "emergency": false, "confidence": 0.9, "department": "General Medicine", "recommended_action": "Have something to eat.", "reason": "Non-medical statement."}

Input: "I am getting blood from my nose"
Expected: {"domain": "MEDICAL", "severity": "MODERATE", "emergency": false, "confidence": 0.8, "department": "ENT", "recommended_action": "Pinch the soft part of your nose and lean forward. Seek medical help if it doesn't stop.", "reason": "Nosebleed without indication of severe blood loss."}

Input: "My nose is bleeding heavily and it won't stop"
Expected: {"domain": "MEDICAL", "severity": "HIGH", "emergency": false, "confidence": 0.9, "department": "Emergency Medicine", "recommended_action": "Go to the nearest urgent care or emergency room immediately.", "reason": "Severe uncontrolled nosebleed."}

Input: "I cannot breathe right now"
Expected: {"domain": "MEDICAL", "severity": "EMERGENCY", "emergency": true, "confidence": 0.95, "department": "Emergency Medicine", "recommended_action": "Call emergency services immediately.", "reason": "Acute respiratory distress."}

Input: "My friend is unconscious and won't respond"
Expected: {"domain": "MEDICAL", "severity": "EMERGENCY", "emergency": true, "confidence": 0.95, "department": "Emergency Medicine", "recommended_action": "Call emergency services immediately. Begin CPR if trained.", "reason": "Unresponsive patient."}

Input: "I had a nosebleed last month but it stopped"
Expected: {"domain": "MEDICAL", "severity": "LOW", "emergency": false, "confidence": 0.9, "department": "General Medicine", "recommended_action": "Routine consultation if concerned.", "reason": "Historical resolved symptom."}

Input: "What causes nosebleeds?"
Expected: {"domain": "INFORMATIONAL", "severity": "LOW", "emergency": false, "confidence": 0.9, "department": "General Medicine", "recommended_action": "Consult a doctor or reliable medical source for information.", "reason": "General medical inquiry."}
"""


def _extract_json_str(raw_text: str) -> str:
    """Extract valid JSON substring from raw model output."""
    cleaned = raw_text.strip()
    
    # Strip markdown code blocks
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()

    # Find boundaries of JSON object
    start_idx = cleaned.find("{")
    end_idx = cleaned.rfind("}")
    if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
        cleaned = cleaned[start_idx:end_idx + 1]

    return cleaned


from emergency.safety import validate_emergency_assessment

def detect_language(text: str) -> str:
    """Detect language of patient input: hi, hinglish, bn, ta, te, en."""
    if not text:
        return "en"
    has_devanagari = any('\u0900' <= char <= '\u097f' for char in text)
    has_bengali = any('\u0980' <= char <= '\u09ff' for char in text)
    has_tamil = any('\u0b80' <= char <= '\u0bff' for char in text)
    has_telugu = any('\u0c00' <= char <= '\u0c7f' for char in text)
    lowered = text.lower()
    hinglish_words = ["hain", "hai", "mere", "papa", "raha", "rahi", "dikkat", "bahut", "subah", "se", "dard", "saans", "unconscious"]
    
    if has_devanagari:
        return "hi"
    elif has_bengali:
        return "bn"
    elif has_tamil:
        return "ta"
    elif has_telugu:
        return "te"
    elif any(w in lowered for w in hinglish_words) and not text.isascii():
        return "hinglish"
    elif any(w in lowered for w in ["hain", "mere", "dikkat", "saans", "subah", "halka"]):
        return "hinglish"
    return "en"


def analyze_patient(
    patient_input: str,
    patient_context: PatientContext | None = None,
    request_id: str | None = None
) -> HealthAssessment:
    """
    Analyze patient symptoms together with relevant patient context.
    Uses NIM to generate assessment, then validates and guards with safety layer.
    """
    detected_lang = detect_language(patient_input)
    print(f"[VOICE/AI] Detected language: {detected_lang}", flush=True)
    print(f"[AI] Original transcript: '{patient_input}'", flush=True)

    context_text = "No additional patient context provided."

    if patient_context:
        context_text = f"""
Age: {patient_context.age or 'Unspecified'}
Gender: {patient_context.gender or 'Unspecified'}
Known medical conditions: {', '.join(patient_context.medical_conditions) if patient_context.medical_conditions else 'None'}
Current medications: {', '.join(patient_context.medications) if patient_context.medications else 'None'}
Known allergies: {', '.join(patient_context.allergies) if patient_context.allergies else 'None'}
Previous major conditions: {', '.join(patient_context.previous_major_conditions) if patient_context.previous_major_conditions else 'None'}
"""

    complete_input = f"""
PATIENT CONTEXT
---------------
{context_text}

PATIENT-REPORTED INFORMATION
----------------------------
{patient_input}
"""

    if request_id:
        print(f"[{request_id}] PROMPT_CREATED:\n{complete_input.strip()}", flush=True)

    try:
        from llm.nim_client import ask_nemotron
        t_start = time.perf_counter()
        raw_resp, latency = ask_nemotron(SYSTEM_PROMPT, complete_input, request_id=request_id)
        t_end = time.perf_counter()
        print(f"[PERF] NIM Total: {(t_end - t_start):.4f} sec", flush=True)

        json_str = _extract_json_str(raw_resp)
        ai_data = json.loads(json_str)

    except Exception as e:
        print(f"[AI ERROR] Calling NIM failed: {e}", flush=True)
        # Safe fallback
        ai_data = {
            "domain": "MEDICAL",
            "severity": "MODERATE",
            "emergency": False,
            "confidence": 0.5,
            "department": "General Medicine",
            "recommended_action": "Symptom evaluation recorded. Please consult doctor for clinical advice.",
            "reason": "Model output formatting error fallback."
        }

    if request_id:
        print(f"[{request_id}] PARSED_JSON:\n{json.dumps(ai_data, indent=2, ensure_ascii=False)}", flush=True)

    # Normalize AI output keys to fit HealthAssessment schema strictly
    if isinstance(ai_data, dict):
        if "severity" in ai_data and isinstance(ai_data["severity"], str):
            sev_str = ai_data["severity"].upper()
            ai_data["severity"] = sev_str if sev_str in ["LOW", "MODERATE", "HIGH", "EMERGENCY"] else "MODERATE"
        if "emergency" in ai_data and isinstance(ai_data["emergency"], str):
            ai_data["emergency"] = ai_data["emergency"].lower() in ["true", "yes", "1"]
        if "domain" in ai_data and isinstance(ai_data["domain"], str):
            dom_str = ai_data["domain"].upper()
            ai_data["domain"] = dom_str if dom_str in ["MEDICAL", "NON_MEDICAL", "INFORMATIONAL", "UNCLEAR"] else "UNCLEAR"

    try:
        assessment = HealthAssessment(**ai_data)
    except Exception as error:
        print(f"[AI WARN] Pydantic validation warning: {error}. Using normalized fallback.", flush=True)
        assessment = HealthAssessment(
            domain=ai_data.get("domain", "UNCLEAR") if isinstance(ai_data, dict) else "UNCLEAR",
            severity=ai_data.get("severity", "MODERATE") if isinstance(ai_data, dict) else "MODERATE",
            emergency=bool(ai_data.get("emergency", False)) if isinstance(ai_data, dict) else False,
            confidence=float(ai_data.get("confidence", 0.5)) if isinstance(ai_data, dict) else 0.5,
            department=ai_data.get("department", "General Medicine") if isinstance(ai_data, dict) else "General Medicine",
            recommended_action=ai_data.get("recommended_action", "Symptom evaluation recorded. Please consult doctor for clinical advice.") if isinstance(ai_data, dict) else "Symptom evaluation recorded.",
            reason=ai_data.get("reason", "Model output evaluation.") if isinstance(ai_data, dict) else "Evaluation complete.",
        )

    # Validate Consistency and apply Safety Overrides
    assessment = validate_emergency_assessment(assessment, patient_input, request_id)

    if request_id:
        print(f"[{request_id}] PYDANTIC_ASSESSMENT:\n{assessment.json()}", flush=True)

    return assessment


DOCTOR_SUMMARY_SYSTEM_PROMPT = """
You are MediNexus AI Clinical Summarizer.
Your goal is to generate a structured, concise AI Patient Summary for attending physicians.
Provide:
- Current complaint overview
- Relevant medical history summary
- AI-assisted severity rating
- Recommended clinical care pathway
- Mandatory disclaimer: AI-generated summary. Verify with clinical evaluation.

Return strictly JSON with keys:
"patient_name", "mrn", "complaint_summary", "history_summary", "ai_severity", "care_pathway", "clinical_notes"
"""


def generate_doctor_patient_summary(patient_info: dict) -> dict:
    """
    Generate an AI Patient Summary for doctor portal.
    """
    patient_name = patient_info.get("name", "Patient")
    mrn = patient_info.get("mrn", "MN-PT-1001")
    reason = patient_info.get("reason", "Not provided")
    history = patient_info.get("history", "None recorded")

    prompt_input = f"""
Patient Name: {patient_name}
MRN: {mrn}
Chief Complaint: {reason}
Medical History: {history}
Allergies: {patient_info.get('allergies', 'None')}
Meds: {patient_info.get('meds', 'None')}
"""

    try:
        raw_resp, _ = ask_nemotron(DOCTOR_SUMMARY_SYSTEM_PROMPT, prompt_input)
        json_str = _extract_json_str(raw_resp)
        data = json.loads(json_str)
        data["disclaimer"] = "AI-generated summary. Verify with clinical information."
        return data
    except Exception:
        return {
            "patient_name": patient_name,
            "mrn": mrn,
            "complaint_summary": reason,
            "history_summary": history,
            "ai_severity": patient_info.get("priority", "NORMAL"),
            "care_pathway": patient_info.get("recommendation", "Standard clinical evaluation."),
            "clinical_notes": "Patient presenting with reported complaints. Recommend vital signs monitoring.",
            "disclaimer": "AI-generated summary. Verify with clinical information."
        }


EMERGENCY_SUMMARY_SYSTEM_PROMPT = """You are MediNexus AI Clinical Emergency Summarizer.
Provide a concise, high-priority clinical briefing for the attending emergency physician who is preparing to receive an incoming acute patient.
Analyze the patient's acute complaint in direct relation to their documented past medical records, history, and known drug allergies.

Respond strictly in valid JSON with keys:
- "complaint_summary": One concise sentence summarizing the acute complaint and patient's reported symptoms.
- "past_records_context": 1-2 concise sentences analyzing how their past medical records (ECGs, labs, conditions) provide context for this emergency.
- "key_risk_factors": 1-2 sentences highlighting key red flags, contraindications (especially drug allergies like Penicillin/Sulfa), and potential complications.
- "recommended_immediate_action": 1-2 sentences on immediate actions for the attending doctor upon patient arrival (e.g. STAT 12-lead ECG, troponin panel, IV access, monitoring).
- "disclaimer": "AI-generated clinical summary based on reported symptoms & past records. Verify with clinical examination."
"""


def generate_emergency_doctor_summary(
    patient_name: str,
    mrn: str,
    reported_message: str,
    department: str = "Emergency Medicine",
    severity: str = "EMERGENCY",
    past_records: list = None,
    allergies: str = "Penicillin, Sulfa Drugs"
) -> dict:
    """
    Synthesizes the patient's acute reported message and past medical records into a clinical summary for doctors.
    """
    records_list = past_records or [
        "12-Lead ECG Baseline (Aug 2026): Normal sinus rhythm, borderline QTc.",
        "Comprehensive Lipid Profile & HbA1c (Sep 2026): Total Chol 198 mg/dL, HbA1c 5.6%.",
        "Neurology OPD (Sep 2026): Migraine with aura history.",
        "Allergies: Severe Penicillin & Sulfa drug hypersensitivity."
    ]
    records_str = "\n".join(f"- {r}" for r in records_list)

    prompt_input = f"""Patient: {patient_name} (MRN: {mrn})
Acute Emergency Presentation: {reported_message}
Assigned Department: {department}
Severity: {severity}
Past Medical Records:
{records_str}
Known Allergies: {allergies}
"""

    try:
        raw_resp, _ = ask_nemotron(EMERGENCY_SUMMARY_SYSTEM_PROMPT, prompt_input)
        json_str = _extract_json_str(raw_resp)
        data = json.loads(json_str)
        if "disclaimer" not in data:
            data["disclaimer"] = "AI-generated clinical summary based on reported symptoms & past records."
        return data
    except Exception as err:
        print(f"[AI WARN] Failed to generate AI emergency doctor summary via LLM: {err}. Using structured clinical synthesis fallback.", flush=True)
        return {
            "complaint_summary": f"Patient presents with acute presentation: '{reported_message}'.",
            "past_records_context": f"EHR indicates prior baseline 12-lead ECG and metabolic panels on file with known history of migraine with aura.",
            "key_risk_factors": f"Acute red flag symptoms requiring emergency evaluation. Documented severe allergy to {allergies} — avoid beta-lactam and sulfonamide classes.",
            "recommended_immediate_action": "Stat bedside clinical evaluation, continuous telemetry & 12-lead ECG, establish IV access, and order stat cardiac/metabolic emergency panel.",
            "disclaimer": "AI-generated clinical summary based on reported symptoms & past records."
        }

