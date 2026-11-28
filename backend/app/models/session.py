import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Enum, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class SessionStatus(str, enum.Enum):
    active = "active"
    expired = "expired"
    terminated = "terminated"


class Session(Base):
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    device_id = Column(Integer, ForeignKey("devices.id", ondelete="SET NULL"), nullable=True)
    ip_address = Column(String(45), nullable=True)   # IPv4 or IPv6
    location = Column(String(100), nullable=True, default="Normal")
    login_time = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    last_activity = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    status = Column(Enum(SessionStatus), nullable=False, default=SessionStatus.active)

    # Relationships
    user = relationship("User", back_populates="sessions")
    device = relationship("Device", back_populates="sessions")
    access_requests = relationship("AccessRequest", back_populates="session")
