"""Risk engine router — simulator and standalone evaluation endpoints."""
import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import require_admin
from app.models.user import User
from app.models.risk_assessment import RiskAssessment
from app.schemas.access import RiskAssessmentResponse
from app.services.access_service import process_simulator_request

router = APIRouter(prefix="/risk", tags=["Risk Engine"])


class SimulatorRequest(BaseModel):
    """Input schema for the admin scenario simulator."""
    user_id: int
    trust_status: str = "unknown"           # trusted | untrusted | unknown | compromised
    security_posture: str = "unknown"       # healthy | warning | compromised | unknown
    location: str = "Normal"               # Normal | New | Suspicious
    access_hour: int = 10                  # 0–23
    resource_sensitivity: str = "low"      # low | medium | high | critical
    failed_login_attempts: int = 0
    recent_denied_attempts: int = 0
    resource_id: Optional[int] = None
    device_id: Optional[int] = None


class SimulatorResponse(BaseModel):
    overall_score: float
    identity_risk: float
    device_risk: float
    location_risk: float
    time_risk: float
    behavior_risk: float
    resource_sensitivity_score: float
    decision: str
    decision_reasons: list
    factor_details: dict
    hard_rule_applied: bool
    thresholds: dict


@router.post("/evaluate", response_model=SimulatorResponse)
def evaluate_risk(
    payload: SimulatorRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """
    Admin-only risk engine simulator.
    Runs the full risk + policy pipeline with user-supplied context values.
    Records the result as a real access request so it appears on dashboards.
    """
    try:
        result = process_simulator_request(
            db=db,
            simulator_user_id=payload.user_id,
            trust_status=payload.trust_status,
            security_posture=payload.security_posture,
            location=payload.location,
            access_hour=payload.access_hour,
            resource_sensitivity=payload.resource_sensitivity,
            failed_login_attempts=payload.failed_login_attempts,
            recent_denied_attempts=payload.recent_denied_attempts,
            resource_id=payload.resource_id,
            device_id=payload.device_id,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    rr = result["risk_result"]
    pd = result["policy_decision"]
    th = result["thresholds"]

    return SimulatorResponse(
        overall_score=rr.overall_score,
        identity_risk=rr.identity_risk,
        device_risk=rr.device_risk,
        location_risk=rr.location_risk,
        time_risk=rr.time_risk,
        behavior_risk=rr.behavior_risk,
        resource_sensitivity_score=rr.resource_sensitivity_score,
        decision=pd.decision,
        decision_reasons=pd.reasons,
        factor_details=rr.factor_details,
        hard_rule_applied=pd.hard_rule_applied,
        thresholds={"allow_max": th.allow_max_score, "restrict_max": th.restrict_max_score},
    )


@router.get("/{access_request_id}", response_model=RiskAssessmentResponse)
def get_risk_assessment(
    access_request_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Retrieve the full risk assessment for a specific access request. Admin only."""
    assessment = db.query(RiskAssessment).filter(
        RiskAssessment.access_request_id == access_request_id
    ).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Risk assessment not found")
    return assessment
