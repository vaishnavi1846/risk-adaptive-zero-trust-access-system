from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.device import TrustStatus, SecurityPosture


class DeviceCreate(BaseModel):
    device_name: str
    device_type: str = "workstation"
    operating_system: str = "Unknown"
    trust_status: TrustStatus = TrustStatus.unknown
    security_posture: SecurityPosture = SecurityPosture.unknown


class DeviceUpdate(BaseModel):
    trust_status: Optional[TrustStatus] = None
    security_posture: Optional[SecurityPosture] = None
    device_name: Optional[str] = None
    operating_system: Optional[str] = None


class DeviceResponse(BaseModel):
    id: int
    user_id: int
    device_name: str
    device_type: str
    operating_system: str
    trust_status: TrustStatus
    security_posture: SecurityPosture
    last_seen: Optional[datetime] = None
    registered_at: datetime
    username: Optional[str] = None  # populated by join

    model_config = {"from_attributes": True}
