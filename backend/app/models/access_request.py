import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Enum, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base


class AccessDecision(str, enum.Enum):
    allow = "allow"
    restrict = "restrict"
    deny = "deny"


class AccessRequest(Base):
    __tablename__ = "access_requests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    device_id = Column(Integer, ForeignKey("devices.id", ondelete="SET NULL"), nullable=True)
    resource_id = Column(Integer, ForeignKey("resources.id", ondelete="CASCADE"), nullable=False)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="SET NULL"), nullable=True)
    requested_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    decision = Column(Enum(AccessDecision), nullable=False)
    risk_score = Column(Float, nullable=False)
    reason = Column(Text, nullable=True)  # JSON-serialised list of reason strings

    # Relationships
    user = relationship("User", back_populates="access_requests")
    device = relationship("Device", back_populates="access_requests")
    resource = relationship("Resource", back_populates="access_requests")
    session = relationship("Session", back_populates="access_requests")
    risk_assessment = relationship("RiskAssessment", back_populates="access_request", uselist=False)
    security_events = relationship("SecurityEvent", back_populates="access_request")
