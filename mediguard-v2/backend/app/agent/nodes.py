from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage, ToolMessage
from app.agent.state import AgentState
from app.agent.tools import TOOLS
from app.agent.prompts import build_system_prompt
from app.knowledge.medical_kb import search_knowledge_base
from app.config import get_settings
from app.utils.token_counter import count_tokens, estimate_cost

settings = get_settings()

EMERGENCY_KEYWORDS = [
    "can't breathe", "cannot breathe", "chest pain", "heart attack", "stroke",
    "unconscious", "not breathing", "seizure", "convulsion", "severe bleeding",
    "anaphylaxis", "allergic reaction severe", "overdose", "poisoning",
    "meningitis", "high fever infant", "fever baby", "dying", "911", "112",
]


def get_llm(model: str = None, tools: bool = False):
    m = model or settings.DEFAULT_MODEL
    llm = ChatOpenAI(
        model=m,
        temperature=0.3,
        streaming=False,
        api_key=settings.OPENAI_API_KEY,
    )
    if tools:
        return llm.bind_tools(TOOLS)
    return llm


def safety_classifier_node(state: AgentState) -> dict:
    last_message = ""
    for msg in reversed(state["messages"]):
        if hasattr(msg, "content") and msg.content:
            last_message = msg.content.lower()
            break

    emergency = any(kw in last_message for kw in EMERGENCY_KEYWORDS)
    risk = "critical" if emergency else "low"

    return {
        "emergency_detected": emergency,
        "risk_level": risk,
        "react_steps": [{"step": "safety_check", "emergency": emergency, "risk": risk}],
    }


async def agent_reasoner_node(state: AgentState) -> dict:
    last_message = ""
    for msg in reversed(state["messages"]):
        if hasattr(msg, "content") and msg.content and not isinstance(msg, AIMessage):
            last_message = msg.content
            break

    kb_results = search_knowledge_base(last_message, top_k=3)
    language = state.get("language", "en")
    file_context = state.get("file_context", "")

    system_prompt = build_system_prompt(
        user_profile=state.get("user_profile", {}),
        memories=state.get("long_term_memories", []),
        kb_results=kb_results,
        file_context=file_context,
        language=language,
    )

    llm = get_llm(
        state.get("user_settings", {}).get("model", settings.DEFAULT_MODEL),
        tools=True,
    )

    messages = [SystemMessage(content=system_prompt)] + list(state["messages"])
    response = await llm.ainvoke(messages)

    print(f"[Agent] Response length: {len(response.content or '')} | Tool calls: {bool(getattr(response, 'tool_calls', None))}")

    input_tokens = count_tokens(system_prompt + last_message)
    output_tokens = count_tokens(response.content or "")
    cost = estimate_cost(input_tokens, output_tokens)

    steps = list(state.get("react_steps", []))
    steps.append({"step": "reasoning", "tool_calls": bool(response.tool_calls)})

    return {
        "messages": [response],
        "react_steps": steps,
        "tokens_used": state.get("tokens_used", 0) + input_tokens + output_tokens,
        "cost_usd": state.get("cost_usd", 0.0) + cost,
    }


async def tool_executor_node(state: AgentState) -> dict:
    tool_map = {t.name: t for t in TOOLS}
    last_message = state["messages"][-1]
    tool_results = {}
    result_messages = []

    if hasattr(last_message, "tool_calls") and last_message.tool_calls:
        for tc in last_message.tool_calls:
            tool_name = tc["name"]
            tool_args = tc["args"]
            try:
                tool = tool_map.get(tool_name)
                if tool:
                    result = await tool.ainvoke(tool_args)
                    tool_results[tool_name] = str(result)
                    result_messages.append(
                        ToolMessage(content=str(result), tool_call_id=tc["id"])
                    )
            except Exception as e:
                tool_results[tool_name] = f"Error: {str(e)}"
                result_messages.append(
                    ToolMessage(content=f"Error: {str(e)}", tool_call_id=tc["id"])
                )

    return {
        "messages": result_messages,
        "tool_results": tool_results,
    }


def hitl_checkpoint_node(state: AgentState) -> dict:
    risk = state.get("risk_level", "low")
    emergency = state.get("emergency_detected", False)
    hitl_required = risk in ["critical", "high"] or emergency
    reason = ""
    if emergency:
        reason = "⚠️ Emergency situation detected. Please review before proceeding."
    elif risk == "high":
        reason = "High-risk symptoms detected. Please review the AI response before it is sent."
    return {
        "hitl_required": hitl_required,
        "hitl_reason": reason,
        "hitl_triggered": hitl_required,
    }


async def response_formatter_node(state: AgentState) -> dict:
    last_ai = None
    for msg in reversed(state["messages"]):
        if isinstance(msg, AIMessage) and msg.content:
            last_ai = msg
            break

    if not last_ai:
        return {
            "detected_symptoms": [],
        }

    content_lower = last_ai.content.lower()
    symptom_keywords = [
        "headache", "fever", "cough", "pain", "nausea", "vomiting",
        "diarrhea", "fatigue", "rash", "swelling", "bleeding",
        "dizziness", "shortness of breath",
    ]
    detected = [s for s in symptom_keywords if s in content_lower]

    return {
        "detected_symptoms": detected,
    }


def memory_node(state: AgentState) -> dict:
    return {
        "long_term_memories": state.get("long_term_memories", []),
    }