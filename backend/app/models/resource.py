import enum
from sqlalchemy import Column, Integer, String, Enum, Text
from sqlalchemy.orm import relationship
from app.database import Base


class ResourceSensitivity(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class ResourceType(str, enum.Enum):
    public = "public"
    internal = "internal"
    sensitive = "sensitive"
    critical = "critical"


class Resource(Base):
    __tablename__ = "resources"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    sensitivity = Column(Enum(ResourceSensitivity), nullable=False, default=ResourceSensitivity.low)
    resource_type = Column(Enum(ResourceType), nullable=False, default=ResourceType.public)
    required_trust_level = Column(String(50), nullable=False, default="untrusted")

    # Relationships
    access_requests = relationship("AccessRequest", back_populates="resource")
