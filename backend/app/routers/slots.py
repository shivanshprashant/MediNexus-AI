import uuid
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
import asyncpg
from app.core.database import get_db_pool

router = APIRouter(prefix="/doctor-slots", tags=["Doctor Slots"])


class SlotCreateRequest(BaseModel):
    start_time: str
    end_time: str


@router.get("")
async def list_doctor_slots(pool: asyncpg.Pool = Depends(get_db_pool)):
    if not pool:
        return []
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            "SELECT id, start_time, end_time, created_at FROM doctor_slots ORDER BY start_time ASC"
        )
        return [
            {
                "id": r["id"],
                "startTime": r["start_time"],
                "endTime": r["end_time"],
            }
            for r in rows
        ]


@router.post("")
async def create_doctor_slot(req: SlotCreateRequest, pool: asyncpg.Pool = Depends(get_db_pool)):
    if not pool:
        raise HTTPException(status_code=503, detail="Database unavailable")
    if not req.start_time or not req.end_time or req.start_time >= req.end_time:
        raise HTTPException(status_code=400, detail="Invalid start/end time")
    slot_id = f"slot-{uuid.uuid4().hex[:8]}"
    async with pool.acquire() as conn:
        await conn.execute(
            "INSERT INTO doctor_slots (id, start_time, end_time) VALUES ($1, $2, $3)",
            slot_id,
            req.start_time,
            req.end_time,
        )
    return {"id": slot_id, "startTime": req.start_time, "endTime": req.end_time}


@router.delete("/{slot_id}")
async def delete_doctor_slot(slot_id: str, pool: asyncpg.Pool = Depends(get_db_pool)):
    if not pool:
        raise HTTPException(status_code=503, detail="Database unavailable")
    async with pool.acquire() as conn:
        await conn.execute("DELETE FROM doctor_slots WHERE id = $1", slot_id)
    return {"deleted": True, "id": slot_id}
