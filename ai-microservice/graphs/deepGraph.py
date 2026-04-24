from langgraph.graph import StateGraph, END
from states import DeepState
from agents import(
    deepQuestionsAgent,
    analysisAgent,
    visulizationAgent,
    retriverAgent
)


graph_buiulder = StateGraph(DeepState)

graph_buiulder.add_node("retriverAgent", retriverAgent)
graph_buiulder.add_node("deepQuestionsAgent", deepQuestionsAgent)
graph_buiulder.add_node("analysisAgent", analysisAgent)
graph_buiulder.add_node("visulizationAgent", visulizationAgent)

graph_buiulder.set_entry_point("retriverAgent")

graph_buiulder.add_edge("retriverAgent","deepQuestionsAgent")
graph_buiulder.add_edge("deepQuestionsAgent", "analysisAgent")
graph_buiulder.add_edge("analysisAgent", "visulizationAgent")
graph_buiulder.add_edge("visulizationAgent", END)

deepGraph = graph_buiulder.compile()