from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class PolicyResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    allow_max_score: float
    restrict_max_score: float
    updated_at: datetime

    model_config = {"from_attributes": True}


class PolicyUpdate(BaseModel):
    allow_max_score: Optional[float] = None
    restrict_max_score: Optional[float] = None
    description: Optional[str] = None
