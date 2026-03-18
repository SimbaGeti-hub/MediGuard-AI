from pydantic import BaseModel
from typing import Optional

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    language: Optional[str] = "en"

class HITLApprovalRequest(BaseModel):
    session_id: str
    approved: bool

class FeedbackRequest(BaseModel):
    message_id: str
    session_id: str
    rating: int
    comment: Optional[str] = None

class ReminderRequest(BaseModel):
    medication_name: str
    dosage: str
    frequency: str
    times: list
    notes: Optional[str] = None

class EmergencyContactRequest(BaseModel):
    name: str
    phone: str
    relationship: str
