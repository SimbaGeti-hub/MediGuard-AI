from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver
from functools import lru_cache
from app.agent.state import AgentState
from app.agent.nodes import (
    safety_classifier_node,
    agent_reasoner_node,
    tool_executor_node,
    hitl_checkpoint_node,
    response_formatter_node,
    memory_node,
)
from app.agent.edges import should_use_tools, should_continue_after_tools


@lru_cache(maxsize=1)
def _build_workflow():
    workflow = StateGraph(AgentState)
    workflow.add_node("safety_classifier", safety_classifier_node)
    workflow.add_node("agent_reasoner", agent_reasoner_node)
    workflow.add_node("tool_executor", tool_executor_node)
    workflow.add_node("hitl_checkpoint", hitl_checkpoint_node)
    workflow.add_node("response_formatter", response_formatter_node)
    workflow.add_node("memory", memory_node)
    workflow.set_entry_point("safety_classifier")
    workflow.add_edge("safety_classifier", "agent_reasoner")
    workflow.add_conditional_edges(
        "agent_reasoner",
        should_use_tools,
        {"tools": "tool_executor", "hitl": "hitl_checkpoint"},
    )
    workflow.add_conditional_edges(
        "tool_executor",
        should_continue_after_tools,
        {"reasoner": "agent_reasoner"},
    )
    workflow.add_edge("hitl_checkpoint", "response_formatter")
    workflow.add_edge("response_formatter", "memory")
    workflow.add_edge("memory", END)
    return workflow


def get_graph():
    workflow = _build_workflow()
    checkpointer = MemorySaver()
    return workflow.compile(checkpointer=checkpointer)