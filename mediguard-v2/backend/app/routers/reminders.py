from fastapi import APIRouter, Depends
from app.dependencies import get_current_user
from app.db.reminders import get_reminders, create_reminder, delete_reminder
from app.schemas.chat import ReminderRequest

router = APIRouter()

@router.get("/")
async def list_reminders(current_user: dict = Depends(get_current_user)):
    reminders = await get_reminders(current_user["user_id"])
    return {"reminders": reminders}

@router.post("/")
async def add_reminder(request: ReminderRequest, current_user: dict = Depends(get_current_user)):
    reminder = await create_reminder(current_user["user_id"], request.dict())
    return reminder

@router.delete("/{reminder_id}")
async def remove_reminder(reminder_id: str, current_user: dict = Depends(get_current_user)):
    await delete_reminder(reminder_id, current_user["user_id"])
    return {"status": "deleted"}
