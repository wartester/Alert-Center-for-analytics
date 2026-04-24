from langgraph.graph import StateGraph, END
from states import chatState
from agents import (
    generator_node,
    memory_update_node,
    retriver_node,
    memory_node,
    clarify_node,
    answer_node
)

def flow(state):
    if state.get("deep_analysis") and not state.get("user_answers"):
        return "clarify_node"
    elif state.get("deep_analysis") and state.get("user_answers"):
        return "generator_node"
    return "generator_node"

graph_builder = StateGraph(chatState)


graph_builder.add_node("memory_node", memory_node)
graph_builder.add_node("retriver_node", retriver_node)
graph_builder.add_node("clarify_node", clarify_node)
graph_builder.add_node("answer_node", answer_node)
graph_builder.add_node("generator_node", generator_node)
graph_builder.add_node("memory_update_node", memory_update_node)

graph_builder.set_entry_point("memory_node")

graph_builder.add_edge("memory_node", "retriver_node")


graph_builder.add_conditional_edges(
    "retriver_node",
    flow,
    {
        "clarify_node": "clarify_node",
        "generator_node": "generator_node"
    }
)

graph_builder.add_edge("clarify_node", END)  
graph_builder.add_edge("generator_node", "memory_update_node")
graph_builder.add_edge("memory_update_node", END)

chatGraph = graph_builder.compile()
