import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Enum, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base


class EventType(str, enum.Enum):
    login_success = "login_success"
    login_failure = "login_failure"
    logout = "logout"
    device_registered = "device_registered"
    new_device_detected = "new_device_detected"
    access_requested = "access_requested"
    access_allowed = "access_allowed"
    access_restricted = "access_restricted"
    access_denied = "access_denied"
    high_risk_detected = "high_risk_detected"
    policy_violation = "policy_violation"
    device_status_changed = "device_status_changed"
    account_locked = "account_locked"


class EventSeverity(str, enum.Enum):
    info = "info"
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class SecurityEvent(Base):
    __tablename__ = "security_events"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    device_id = Column(Integer, ForeignKey("devices.id", ondelete="SET NULL"), nullable=True)
    access_request_id = Column(Integer, ForeignKey("access_requests.id", ondelete="SET NULL"), nullable=True)
    event_type = Column(Enum(EventType), nullable=False)
    severity = Column(Enum(EventSeverity), nullable=False, default=EventSeverity.info)
    description = Column(Text, nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    # Relationships
    user = relationship("User", back_populates="security_events")
    device = relationship("Device", back_populates="security_events")
    access_request = relationship("AccessRequest", back_populates="security_events")
