from llm import llm
from typing import List

def answer_node(state, answers: List[str]):
    state["user_answers"] = answers
    return state
