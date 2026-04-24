from langgraph.graph import StateGraph, END
from agents import generate_insights, identify_negative_insights, get_hr1_opinion, get_hr2_opinion, validate_negative_insights
from states import AgentState

graph_builder = StateGraph(AgentState)

graph_builder.add_node("generate_insights", generate_insights)
graph_builder.add_node("identify_negative_insights", identify_negative_insights)
graph_builder.add_node("get_hr1_opinion", get_hr1_opinion)
graph_builder.add_node("get_hr2_opinion", get_hr2_opinion)

graph_builder.set_entry_point("generate_insights")

graph_builder.add_edge("generate_insights", "identify_negative_insights")

graph_builder.add_conditional_edges(
    "identify_negative_insights",
    validate_negative_insights,
    {
        "retry_identify_negative_insights": "identify_negative_insights",
        "proceed_with_negative": "get_hr1_opinion",
        "proceed_without_negative": "get_hr1_opinion"
    }
)

graph_builder.add_edge("get_hr1_opinion", "get_hr2_opinion")
graph_builder.add_edge("get_hr2_opinion", END)

graph = graph_builder.compile()




