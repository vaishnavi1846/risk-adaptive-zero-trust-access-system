from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from app.database import Base


class AccessPolicy(Base):
    """Stores configurable policy thresholds for the risk-adaptive access engine."""
    __tablename__ = "access_policies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=True)

    # Risk score thresholds — scores ≤ allow_max_score → ALLOW
    # scores ≤ restrict_max_score → RESTRICT, else → DENY
    allow_max_score = Column(Float, nullable=False, default=29.0)
    restrict_max_score = Column(Float, nullable=False, default=59.0)

    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc))
