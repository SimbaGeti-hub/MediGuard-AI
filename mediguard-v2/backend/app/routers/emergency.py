from fastapi import APIRouter, Depends, HTTPException
from app.dependencies import get_current_user
from app.config import get_settings
from app.schemas.chat import EmergencyContactRequest
from app.db.supabase import get_supabase_client
from datetime import datetime

router = APIRouter()
settings = get_settings()

@router.post("/contact")
async def save_emergency_contact(request: EmergencyContactRequest, current_user: dict = Depends(get_current_user)):
    client = get_supabase_client()
    client.table("profiles").upsert({
        "user_id": current_user["user_id"],
        "emergency_contact_name": request.name,
        "emergency_contact_phone": request.phone,
        "emergency_contact_relationship": request.relationship,
        "updated_at": datetime.utcnow().isoformat(),
    }).execute()
    return {"status": "saved"}

@router.post("/alert/{session_id}")
async def send_emergency_alert(session_id: str, current_user: dict = Depends(get_current_user)):
    if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN:
        return {"status": "skipped", "reason": "Twilio not configured"}
    client = get_supabase_client()
    profile_result = client.table("profiles").select("*").eq("user_id", current_user["user_id"]).execute()
    profile = profile_result.data[0] if profile_result.data else {}
    emergency_phone = profile.get("emergency_contact_phone")
    if not emergency_phone:
        return {"status": "no_contact", "reason": "No emergency contact saved"}
    try:
        from twilio.rest import Client as TwilioClient
        twilio = TwilioClient(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        name = profile.get("emergency_contact_name", "Your contact")
        user_name = profile.get("full_name", "A MediGuard AI user")
        twilio.messages.create(
            body=f"MEDIGUARD ALERT: {user_name} may need medical assistance. They reported an emergency via MediGuard AI. Please check on them immediately.",
            from_=settings.TWILIO_PHONE_NUMBER,
            to=emergency_phone
        )
        return {"status": "sent", "to": emergency_phone}
    except Exception as e:
        return {"status": "failed", "error": str(e)}
