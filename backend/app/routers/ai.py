from fastapi import APIRouter
from app.schemas.emergency import SymptomAnalysisRequest, SymptomAnalysisResponse, HospitalRecommendation
from app.services.llm_interface import analyze_symptom_with_llm
from app.core.database import get_db_pool
import math

router = APIRouter(prefix="/ai", tags=["AI & LLM Boundary"])

def haversine(lat1, lon1, lat2, lon2):
    if lat1 is None or lon1 is None or lat2 is None or lon2 is None:
        return 999999.0
    lat1, lon1, lat2, lon2 = float(lat1), float(lon1), float(lat2), float(lon2)
    if lat1 is None or lon1 is None or lat2 is None or lon2 is None:
        return 999999.0
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat/2) * math.sin(dlat/2) + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon/2) * math.sin(dlon/2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    return R * c

@router.post("/symptom-analysis", response_model=SymptomAnalysisResponse)
async def symptom_analysis_boundary(req: SymptomAnalysisRequest):
    res = await analyze_symptom_with_llm(req.symptom_text, {"medical_context": req.medical_context})
    
    hospital = None
    if req.patient_latitude is not None and req.patient_longitude is not None:
        pool = await get_db_pool()
        if pool:
            async with pool.acquire() as conn:
                hospitals = await conn.fetch("SELECT id, name, latitude, longitude FROM hospitals ")
                nearest_hosp = None
                min_dist = 999999.0
                for h in hospitals:
                    dist = haversine(req.patient_latitude, req.patient_longitude, h['latitude'], h['longitude'])
                    if dist < min_dist:
                        min_dist = dist
                        nearest_hosp = h
                
                if nearest_hosp:
                    hospital = HospitalRecommendation(
                        found=True,
                        id=nearest_hosp['id'],
                        name=nearest_hosp['name'],
                        distance_km=round(min_dist, 1)
                    )
                else:
                    hospital = HospitalRecommendation(found=False)

    return SymptomAnalysisResponse(
        severity=res.get("severity", "MODERATE"),
        level=res.get("level", "Routine"),
        recommendation=res.get("recommendation", "Clinical consultation advised."),
        emergency=res.get("emergency", False),
        required_care=res.get("required_care", "General Medicine"),
        ai_summary=res.get("ai_summary", "Automated clinical triage synthesis complete."),
        event_type=res.get("event_type"),
        input_intent=res.get("domain") or res.get("input_intent"),
        subject=res.get("subject"),
        current_event=res.get("current_event"),
        next_step=res.get("next_step"),
        consultation_mode=res.get("consultation_mode"),
        immediate_guidance=res.get("immediate_guidance"),
        hospital=hospital
    )




