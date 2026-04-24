from typing import TypedDict, List


class chatState(TypedDict):
    query: str
    user_id: str
    task_id: str
    response: str
    memory: str
    context: str
    insight: str
    deep_analysis: bool
    clarification_questions: List[str]
    user_answers: List[str]
