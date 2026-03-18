from app.db.supabase import get_supabase_client
from datetime import datetime

async def get_reminders(user_id: str) -> list:
    client = get_supabase_client()
    result = client.table("medication_reminders").select("*").eq("user_id", user_id).eq("active", True).execute()
    return result.data or []

async def create_reminder(user_id: str, data: dict) -> dict:
    client = get_supabase_client()
    data.update({"user_id": user_id, "active": True, "created_at": datetime.utcnow().isoformat()})
    result = client.table("medication_reminders").insert(data).execute()
    return result.data[0] if result.data else {}

async def delete_reminder(reminder_id: str, user_id: str):
    client = get_supabase_client()
    client.table("medication_reminders").update({"active": False}).eq("id", reminder_id).eq("user_id", user_id).execute()
