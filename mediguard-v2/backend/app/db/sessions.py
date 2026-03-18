from app.db.supabase import get_supabase_client
from datetime import datetime


async def create_session(user_id: str) -> dict:
    client = get_supabase_client()
    result = client.table("chat_sessions").insert({
        "user_id": user_id,
        "title": "New Conversation",
        "created_at": datetime.utcnow().isoformat(),
        "updated_at": datetime.utcnow().isoformat(),
    }).execute()
    return result.data[0] if result.data else {}


async def get_user_sessions(user_id: str) -> list:
    client = get_supabase_client()
    result = (
        client.table("chat_sessions")
        .select("*")
        .eq("user_id", user_id)
        .order("updated_at", desc=True)
        .execute()
    )
    return result.data or []


async def update_session_title(session_id: str, title: str):
    client = get_supabase_client()
    client.table("chat_sessions").update({
        "title": title,
        "updated_at": datetime.utcnow().isoformat(),
    }).eq("id", session_id).execute()


async def delete_session(session_id: str, user_id: str):
    client = get_supabase_client()
    client.table("chat_sessions").delete().eq("id", session_id).eq("user_id", user_id).execute()