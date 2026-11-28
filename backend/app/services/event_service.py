"""
Security Event Service — creates audit log entries for all security-relevant actions.
Every call to log_event() writes an immutable record to the security_events table.
"""
import json
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session
from app.models.security_event import SecurityEvent, EventType, EventSeverity


def log_event(
    db: Session,
    event_type: EventType,
    severity: EventSeverity,
    description: str,
    user_id: Optional[int] = None,
    device_id: Optional[int] = None,
    access_request_id: Optional[int] = None,
    ip_address: Optional[str] = None,
) -> SecurityEvent:
    """Create and persist a security event record."""
    event = SecurityEvent(
        user_id=user_id,
        device_id=device_id,
        access_request_id=access_request_id,
        event_type=event_type,
        severity=severity,
        description=description,
        ip_address=ip_address,
        created_at=datetime.now(timezone.utc),
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event
