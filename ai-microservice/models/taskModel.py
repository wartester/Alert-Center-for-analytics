from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class Task(BaseModel):
    title: str = Field(description="Title of the task")
    insightSummary: str = Field(description="Summary of the task")
    status: str = "new"
    priority: str = Field(description="Priority of the task")
    departmentId: str = Field(description="ID of the department the task is related to")
    createdAt: datetime = Field(default_factory=datetime.now(),description="Timestamp of task creation")
    updatedAt: datetime = None
    assignedAt: datetime = None
    completedAt: datetime = None
    lastUpdatedAt: datetime = None
    isArchived: bool = False
    toDoAt: datetime = None
    inProgressAt: datetime = None
    attachments: list = Field(description="List of attachments related to the task")
    assigneeId: str = None
    lastChangedBy: str = None
    emdId: str = Field(description="ID of the embedding document related to the task")

