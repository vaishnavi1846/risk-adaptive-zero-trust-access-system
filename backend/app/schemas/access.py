from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.access_request import AccessDecision


class AccessRequestCreate(BaseModel):
    resource_id: int
    device_id: Optional[int] = None
    location: Optional[str] = "Normal"


class AccessRequestResponse(BaseModel):
    id: int
    user_id: int
    device_id: Optional[int] = None
    resource_id: int
    session_id: Optional[int] = None
    requested_at: datetime
    decision: AccessDecision
    risk_score: float
    reason: Optional[str] = None

    # Populated fields for display
    username: Optional[str] = None
    device_name: Optional[str] = None
    resource_name: Optional[str] = None
    resource_sensitivity: Optional[str] = None

    model_config = {"from_attributes": True}


class AccessRequestDetail(AccessRequestResponse):
    risk_assessment: Optional["RiskAssessmentResponse"] = None


class RiskAssessmentResponse(BaseModel):
    id: int
    access_request_id: int
    overall_score: float
    identity_risk: float
    device_risk: float
    location_risk: float
    time_risk: float
    behavior_risk: float
    resource_sensitivity_score: float
    factor_details: Optional[str] = None
    calculated_at: datetime

    model_config = {"from_attributes": True}


# Update forward reference
AccessRequestDetail.model_rebuild()
