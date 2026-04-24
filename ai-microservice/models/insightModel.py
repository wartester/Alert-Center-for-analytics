from pydantic import BaseModel, Field
from typing import Optional, List
from uuid import uuid4

class Insight(BaseModel):
    title: str = Field(description="Title of the insight with percentage")
    category: str = Field(description="Describes a short line category for attrition")
    task_id: str = Field(default_factory=lambda: str(uuid4()), description="Unique identifier for the insight")
    insightSummary: str = Field(description="Detailed description of the insight")
    department: str = Field(description="Department the insight is related to")
    status: str = Field(default="new", description="Status of the insight (new,todo, in_progress, done)")
    priority: str = Field(default="low", description="Priority of the insight (performance, high risk, critical, attention, normal)")
    number_of_employees: Optional[int] = Field(None, description="Number of employees affected by this insight")
    list_of_employees: List[str]