from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base


class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id = Column(Integer, primary_key=True, index=True)
    access_request_id = Column(
        Integer, ForeignKey("access_requests.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    overall_score = Column(Float, nullable=False)

    # Individual risk components (0–100 each before weighting)
    identity_risk = Column(Float, nullable=False, default=0.0)
    device_risk = Column(Float, nullable=False, default=0.0)
    location_risk = Column(Float, nullable=False, default=0.0)
    time_risk = Column(Float, nullable=False, default=0.0)
    behavior_risk = Column(Float, nullable=False, default=0.0)
    resource_sensitivity_score = Column(Float, nullable=False, default=0.0)

    # JSON-serialised dict with detailed factor explanations
    factor_details = Column(Text, nullable=True)
    calculated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    # Relationships
    access_request = relationship("AccessRequest", back_populates="risk_assessment")
