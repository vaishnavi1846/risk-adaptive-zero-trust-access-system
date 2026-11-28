from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.security_event import EventType, EventSeverity


class SecurityEventResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    device_id: Optional[int] = None
    access_request_id: Optional[int] = None
    event_type: EventType
    severity: EventSeverity
    description: Optional[str] = None
    ip_address: Optional[str] = None
    created_at: datetime

    # Display fields
    username: Optional[str] = None
    device_name: Optional[str] = None

    model_config = {"from_attributes": True}
