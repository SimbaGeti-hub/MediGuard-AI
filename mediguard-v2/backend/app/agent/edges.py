from app.agent.state import AgentState
from langchain_core.messages import AIMessage

def should_use_tools(state: AgentState) -> str:
    last_message = state["messages"][-1] if state["messages"] else None
    if last_message and isinstance(last_message, AIMessage):
        if hasattr(last_message, "tool_calls") and last_message.tool_calls:
            return "tools"
    return "hitl"

def should_continue_after_tools(state: AgentState) -> str:
    return "reasoner"
