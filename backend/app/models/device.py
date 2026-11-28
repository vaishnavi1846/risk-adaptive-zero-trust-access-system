import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Enum, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class TrustStatus(str, enum.Enum):
    trusted = "trusted"
    untrusted = "untrusted"
    unknown = "unknown"
    compromised = "compromised"


class SecurityPosture(str, enum.Enum):
    healthy = "healthy"
    warning = "warning"
    compromised = "compromised"
    unknown = "unknown"


class Device(Base):
    __tablename__ = "devices"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    device_name = Column(String(100), nullable=False)
    device_type = Column(String(50), nullable=False, default="workstation")
    operating_system = Column(String(100), nullable=False, default="Unknown")
    trust_status = Column(Enum(TrustStatus), nullable=False, default=TrustStatus.unknown)
    security_posture = Column(Enum(SecurityPosture), nullable=False, default=SecurityPosture.unknown)
    last_seen = Column(DateTime(timezone=True), nullable=True)
    registered_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    # Relationships
    user = relationship("User", back_populates="devices")
    sessions = relationship("Session", back_populates="device")
    access_requests = relationship("AccessRequest", back_populates="device")
    security_events = relationship("SecurityEvent", back_populates="device")
