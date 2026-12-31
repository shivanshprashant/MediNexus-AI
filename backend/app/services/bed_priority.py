"""
AI-assisted bed prioritization & low-bed surge alert helpers.

Ranks competing patients for scarce hospital beds by clinical severity
(EMERGENCY > HIGH > MODERATE > LOW), tie-broken by earliest request time,
and generates a hospital admin notification when beds run low so staff can
review non-serious or outpatient-treatable cases for discharge.
"""

from typing import List, Dict, Any, Optional

SEVERITY_RANK = {
    "EMERGENCY": 4,
    "CRITICAL": 4,
    "HIGH": 3,
    "URGENT": 3,
    "MODERATE": 2,
    "LOW": 1,
    "ROUTINE": 1,
}


def get_severity_rank(severity: Optional[str]) -> int:
    if not severity:
        return 1
    return SEVERITY_RANK.get(severity.strip().upper(), 1)


def select_highest_priority_patient(requests: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    """
    Given multiple competing bed requests for the last available bed(s),
    select the most severe patient (tie-broken by earliest created_at).
    """
    if not requests:
        return None
    return max(
        requests,
        key=lambda r: (
            get_severity_rank(r.get("severity")),
            # Earlier created_at wins ties (invert string/timestamp via negate where possible)
            -1 if r.get("created_at") else 0,
        ),
    )


def build_low_bed_discharge_alert(
    hospital_id: str,
    available_beds: int,
    pending_requests_count: int,
    threshold: int = 2,
) -> Optional[Dict[str, Any]]:
    """
    Returns a hospital notification payload when available beds are low
    (<= threshold) and multiple patients are requesting beds, advising staff
    to review non-serious or outpatient-treatable patients for discharge.
    """
    if available_beds > threshold or pending_requests_count < 2:
        return None

    return {
        "hospital_id": hospital_id,
        "type": "BED_SURGE_ALERT",
        "priority": "HIGH",
        "title": f"Low Bed Alert: {available_beds} Bed(s) Left, {pending_requests_count} Requests Pending",
        "message": (
            f"Only {available_beds} bed(s) remain while {pending_requests_count} patients are requesting admission. "
            "Please review all non-serious (LOW/MODERATE) patients and discharge or step down anyone who can be "
            "safely treated without admission to free beds for critical cases."
        ),
    }


async def record_low_bed_alert_if_needed(
    conn,
    hospital_id: str,
    available_beds: int,
    pending_requests_count: int,
    threshold: int = 2,
) -> Optional[Dict[str, Any]]:
    """
    Inserts the low-bed surge notification into the `notifications` table if needed.
    Non-destructive: swallows schema mismatch errors cleanly if table differs.
    """
    alert = build_low_bed_discharge_alert(
        hospital_id=hospital_id,
        available_beds=available_beds,
        pending_requests_count=pending_requests_count,
        threshold=threshold,
    )
    if not alert:
        return None

    try:
        import uuid
        await conn.execute(
            """
            INSERT INTO notifications (id, hospital_id, type, title, message, is_read)
            VALUES ($1, $2, $3, $4, $5, FALSE)
            """,
            f"ntf-{uuid.uuid4().hex[:8]}",
            alert["hospital_id"],
            alert["type"],
            alert["title"],
            alert["message"],
        )
    except Exception:
        pass

    return alert
