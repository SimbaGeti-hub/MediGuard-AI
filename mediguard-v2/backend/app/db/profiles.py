from app.db.supabase import get_supabase_client
from datetime import datetime

async def get_profile(user_id: str) -> dict:
    client = get_supabase_client()
    result = client.table("profiles").select("*").eq("user_id", user_id).execute()
    return result.data[0] if result.data else {}

async def upsert_profile(user_id: str, data: dict) -> dict:
    client = get_supabase_client()
    data.update({"user_id": user_id, "updated_at": datetime.utcnow().isoformat()})
    result = client.table("profiles").upsert(data).execute()
    return result.data[0] if result.data else {}
