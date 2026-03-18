from fastapi import APIRouter, Depends
from app.dependencies import get_current_user
from app.schemas.chat import FeedbackRequest
from app.db.supabase import get_supabase_client
from datetime import datetime

router = APIRouter()

@router.post("/")
async def submit_feedback(request: FeedbackRequest, current_user: dict = Depends(get_current_user)):
    client = get_supabase_client()
    client.table("feedback").insert({
        "user_id": current_user["user_id"],
        "message_id": request.message_id,
        "session_id": request.session_id,
        "rating": request.rating,
        "comment": request.comment,
        "created_at": datetime.utcnow().isoformat(),
    }).execute()
    return {"status": "saved"}
