from fastapi import APIRouter, Depends
from app.dependencies import get_current_user
from app.db.sessions import create_session, get_user_sessions, delete_session

router = APIRouter()

@router.post("/")
async def new_session(current_user: dict = Depends(get_current_user)):
    session = await create_session(current_user["user_id"])
    return session

@router.get("/")
async def list_sessions(current_user: dict = Depends(get_current_user)):
    sessions = await get_user_sessions(current_user["user_id"])
    return {"sessions": sessions}

@router.delete("/{session_id}")
async def remove_session(session_id: str, current_user: dict = Depends(get_current_user)):
    await delete_session(session_id, current_user["user_id"])
    return {"status": "deleted"}
