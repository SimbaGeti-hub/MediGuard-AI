from typing import TypedDict, Annotated, List, Optional
from langgraph.graph.message import add_messages

class AgentState(TypedDict):
    messages: Annotated[list, add_messages]
    user_id: str
    session_id: str
    user_profile: dict
    user_settings: dict
    long_term_memories: list
    react_steps: list
    tool_results: dict
    risk_level: str
    emergency_detected: bool
    hitl_required: bool
    hitl_approved: bool
    hitl_reason: str
    hitl_triggered: bool
    tokens_used: int
    cost_usd: float
    detected_symptoms: list
    language: str
    file_context: Optional[str]
