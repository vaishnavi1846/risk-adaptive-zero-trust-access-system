"""Security events router."""
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import require_admin
from app.models.user import User
from app.models.security_event import SecurityEvent
from app.schemas.event import SecurityEventResponse

router = APIRouter(prefix="/security-events", tags=["Security Events"])


@router.get("", response_model=List[SecurityEventResponse])
def list_security_events(
    severity: Optional[str] = Query(None),
    event_type: Optional[str] = Query(None),
    user_id: Optional[int] = Query(None),
    limit: int = Query(200, le=1000),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """List all security events with optional filtering. Admin only."""
    query = db.query(SecurityEvent)

    if severity:
        query = query.filter(SecurityEvent.severity == severity)
    if event_type:
        query = query.filter(SecurityEvent.event_type == event_type)
    if user_id:
        query = query.filter(SecurityEvent.user_id == user_id)

    events = query.order_by(SecurityEvent.created_at.desc()).limit(limit).all()

    result = []
    for e in events:
        er = SecurityEventResponse.model_validate(e)
        er.username = e.user.username if e.user else None
        er.device_name = e.device.device_name if e.device else None
        result.append(er)
    return result
