"""Policies router — read and update risk thresholds."""
from typing import List
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import require_admin
from app.models.user import User
from app.models.policy import AccessPolicy
from app.schemas.policy import PolicyResponse, PolicyUpdate

router = APIRouter(prefix="/policies", tags=["Policies"])


@router.get("", response_model=List[PolicyResponse])
def list_policies(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    return db.query(AccessPolicy).all()


@router.patch("/{policy_id}", response_model=PolicyResponse)
def update_policy(
    policy_id: int,
    payload: PolicyUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Update policy thresholds. Changes immediately affect future access decisions."""
    policy = db.query(AccessPolicy).filter(AccessPolicy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")

    if payload.allow_max_score is not None:
        if payload.allow_max_score < 0 or payload.allow_max_score > 100:
            raise HTTPException(status_code=400, detail="Score must be between 0 and 100")
        policy.allow_max_score = payload.allow_max_score

    if payload.restrict_max_score is not None:
        if payload.restrict_max_score < 0 or payload.restrict_max_score > 100:
            raise HTTPException(status_code=400, detail="Score must be between 0 and 100")
        policy.restrict_max_score = payload.restrict_max_score

    if payload.description is not None:
        policy.description = payload.description

    if policy.allow_max_score >= policy.restrict_max_score:
        raise HTTPException(
            status_code=400,
            detail="allow_max_score must be less than restrict_max_score"
        )

    policy.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(policy)
    return policy
