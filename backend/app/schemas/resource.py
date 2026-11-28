from pydantic import BaseModel
from typing import Optional
from app.models.resource import ResourceSensitivity, ResourceType


class ResourceCreate(BaseModel):
    name: str
    description: Optional[str] = None
    sensitivity: ResourceSensitivity = ResourceSensitivity.low
    resource_type: ResourceType = ResourceType.public
    required_trust_level: str = "untrusted"


class ResourceResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    sensitivity: ResourceSensitivity
    resource_type: ResourceType
    required_trust_level: str

    model_config = {"from_attributes": True}
