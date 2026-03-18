from fastapi import APIRouter, Depends
from app.dependencies import get_current_user
from app.db.symptoms import get_symptom_trends

router = APIRouter()

@router.get("/trends")
async def symptom_trends(days: int = 30, current_user: dict = Depends(get_current_user)):
    trends = await get_symptom_trends(current_user["user_id"], days)
    from collections import Counter
    symptom_counts = Counter(t["symptom"] for t in trends)
    return {
        "trends": trends,
        "summary": [{"symptom": s, "count": c} for s, c in symptom_counts.most_common(10)],
        "total": len(trends),
    }
