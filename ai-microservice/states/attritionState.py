from typing import TypedDict, List
from models import Insight

class AgentState(TypedDict):
    query: str
    employees: str
    dept: str
    cols: List[str]
    insights: List[Insight]
    context: str
    hr1_opinion: str
    hr2_opinion: str
    negative_insights: List[Insight]
    retry_count: int
    emp_count: int
    