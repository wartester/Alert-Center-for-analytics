from typing import TypedDict, List, Annotated


class DeepState(TypedDict):
    query: Annotated[str, "broadcast"]
    taskId: str
    dataset_info: str
    employees_info: str
    questions: List[str]
    analysis_responses:List[dict]
    visulization_responses: List[dict]