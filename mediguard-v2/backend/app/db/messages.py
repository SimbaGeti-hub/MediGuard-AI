from app.db.supabase import get_supabase_client
from datetime import datetime


async def save_message(
    session_id: str,
    user_id: str,
    role: str,
    content: str,
    agent_steps: list = None,
    tokens_used: int = 0,
    cost_usd: float = 0.0,
    model_used: str = "",
    risk_level: str = "low",
    hitl_triggered: bool = False,
) -> dict:
    client = get_supabase_client()

    # agent_steps must be a plain list — never json.dumps()
    # because the column is jsonb, Supabase handles serialisation
    steps = agent_steps or []
    if isinstance(steps, str):
        # safety: if somehow a string arrives, store empty list
        steps = []

    result = client.table("chat_messages").insert({
        "session_id": session_id,
        "user_id": user_id,
        "role": role,
        "content": content,
        "agent_steps": steps,
        "tokens_used": int(tokens_used or 0),
        "cost_usd": float(cost_usd or 0),
        "model_used": model_used or "",
        "risk_level": risk_level or "low",
        "hitl_triggered": bool(hitl_triggered),
        "created_at": datetime.utcnow().isoformat(),
    }).execute()

    return result.data[0] if result.data else {}


async def get_session_messages(session_id: str, user_id: str) -> list:
    client = get_supabase_client()

    result = (
        client.table("chat_messages")
        .select(
            "id, session_id, user_id, role, content, "
            "tokens_used, cost_usd, model_used, risk_level, "
            "hitl_triggered, created_at"
        )
        .eq("session_id", session_id)
        .order("created_at")
        .execute()
    )

    messages = []
    for row in (result.data or []):
        messages.append({
            "id":             str(row.get("id", "")),
            "session_id":     str(row.get("session_id", "")),
            "user_id":        str(row.get("user_id", "")),
            "role":           row.get("role", "user"),
            "content":        row.get("content", ""),
            "agent_steps":    [],
            "tool_calls":     [],
            "tokens_used":    int(row.get("tokens_used") or 0),
            "cost_usd":       float(row.get("cost_usd") or 0),
            "model_used":     row.get("model_used", ""),
            "risk_level":     row.get("risk_level", "low") or "low",
            "hitl_triggered": bool(row.get("hitl_triggered", False)),
            "created_at":     row.get("created_at", ""),
        })

    return messages