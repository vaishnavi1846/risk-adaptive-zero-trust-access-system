"""Access control router — the heart of the Zero Trust request flow."""
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import get_current_user, require_admin
from app.models.user import User, UserRole
from app.models.access_request import AccessRequest, AccessDecision
from app.models.risk_assessment import RiskAssessment
from app.schemas.access import AccessRequestCreate, AccessRequestResponse, AccessRequestDetail, RiskAssessmentResponse
from app.services.access_service import process_access_request

router = APIRouter(prefix="/access", tags=["Access Control"])


@router.post("/request", response_model=AccessRequestResponse)
def request_access(
    payload: AccessRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Submit an access request for a resource.
    The system collects context, runs the risk engine, applies policy,
    stores the result, and returns the decision.
    Normal users receive the decision without raw risk score details.
    """
    try:
        ar = process_access_request(
            db=db,
            user=current_user,
            resource_id=payload.resource_id,
            device_id=payload.device_id,
            location=payload.location or "Normal",
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return _enrich_ar(ar)


@router.get("/requests", response_model=List[AccessRequestResponse])
def list_access_requests(
    decision: Optional[str] = Query(None),
    user_id: Optional[int] = Query(None),
    resource_id: Optional[int] = Query(None),
    limit: int = Query(100, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List access requests.
    Admins see all; users see only their own.
    Supports filtering by decision, user, and resource.
    """
    query = db.query(AccessRequest)

    if current_user.role != UserRole.admin:
        query = query.filter(AccessRequest.user_id == current_user.id)
    elif user_id:
        query = query.filter(AccessRequest.user_id == user_id)

    if decision:
        try:
            query = query.filter(AccessRequest.decision == AccessDecision(decision))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid decision value: {decision}")

    if resource_id:
        query = query.filter(AccessRequest.resource_id == resource_id)

    requests = query.order_by(AccessRequest.requested_at.desc()).limit(limit).all()
    return [_enrich_ar(ar) for ar in requests]


@router.get("/requests/{request_id}", response_model=AccessRequestDetail)
def get_access_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get full detail of an access request including risk breakdown. Admins see all."""
    ar = db.query(AccessRequest).filter(AccessRequest.id == request_id).first()
    if not ar:
        raise HTTPException(status_code=404, detail="Access request not found")
    if current_user.role != UserRole.admin and ar.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access forbidden")

    detail = AccessRequestDetail(**_enrich_ar(ar).model_dump())

    # Attach risk assessment for admin view
    if current_user.role == UserRole.admin and ar.risk_assessment:
        detail.risk_assessment = RiskAssessmentResponse.model_validate(ar.risk_assessment)

    return detail


def _enrich_ar(ar: AccessRequest) -> AccessRequestResponse:
    """Add display-friendly fields from related objects."""
    resp = AccessRequestResponse.model_validate(ar)
    if ar.user:
        resp.username = ar.user.username
    if ar.device:
        resp.device_name = ar.device.device_name
    if ar.resource:
        resp.resource_name = ar.resource.name
        resp.resource_sensitivity = ar.resource.sensitivity.value if hasattr(ar.resource.sensitivity, 'value') else str(ar.resource.sensitivity)
    return resp
