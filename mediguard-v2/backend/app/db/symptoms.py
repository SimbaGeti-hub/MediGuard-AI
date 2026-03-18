from app.db.supabase import get_supabase_client
from datetime import datetime

async def save_symptom(user_id: str, session_id: str, symptoms: list, risk_level: str):
    client = get_supabase_client()
    for symptom in symptoms:
        client.table("symptom_history").insert({
            "user_id": user_id, "session_id": session_id,
            "symptom": symptom, "risk_level": risk_level,
            "recorded_at": datetime.utcnow().isoformat(),
        }).execute()

async def get_symptom_trends(user_id: str, days: int = 30) -> list:
    client = get_supabase_client()
    from datetime import timedelta
    since = (datetime.utcnow() - timedelta(days=days)).isoformat()
    result = client.table("symptom_history").select("*").eq("user_id", user_id).gte("recorded_at", since).order("recorded_at", desc=True).execute()
    return result.data or []
