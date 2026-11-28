"""Devices router — device registration and trust management."""
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import get_current_user, require_admin
from app.models.user import User, UserRole
from app.models.device import Device
from app.schemas.device import DeviceCreate, DeviceUpdate, DeviceResponse
from app.services.event_service import log_event
from app.models.security_event import EventType, EventSeverity

router = APIRouter(prefix="/devices", tags=["Devices"])


@router.get("", response_model=List[DeviceResponse])
def list_devices(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Admins see all devices; users see only their own."""
    query = db.query(Device)
    if current_user.role != UserRole.admin:
        query = query.filter(Device.user_id == current_user.id)
    devices = query.order_by(Device.registered_at.desc()).all()

    # Enrich with username
    result = []
    for d in devices:
        dr = DeviceResponse.model_validate(d)
        dr.username = d.user.username if d.user else None
        result.append(dr)
    return result


@router.post("", response_model=DeviceResponse, status_code=201)
def register_device(
    payload: DeviceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Register a new device for the authenticated user."""
    device = Device(
        user_id=current_user.id,
        device_name=payload.device_name,
        device_type=payload.device_type,
        operating_system=payload.operating_system,
        trust_status=payload.trust_status,
        security_posture=payload.security_posture,
        registered_at=datetime.now(timezone.utc),
        last_seen=datetime.now(timezone.utc),
    )
    db.add(device)
    db.commit()
    db.refresh(device)

    log_event(
        db, EventType.device_registered, EventSeverity.info,
        f"Device '{device.device_name}' registered by {current_user.username}",
        user_id=current_user.id, device_id=device.id,
    )

    dr = DeviceResponse.model_validate(device)
    dr.username = current_user.username
    return dr


@router.patch("/{device_id}", response_model=DeviceResponse)
def update_device(
    device_id: int,
    payload: DeviceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update device trust/posture status. Admin can update any device."""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    if current_user.role != UserRole.admin and device.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access forbidden")

    old_trust = device.trust_status
    if payload.trust_status is not None:
        device.trust_status = payload.trust_status
    if payload.security_posture is not None:
        device.security_posture = payload.security_posture
    if payload.device_name is not None:
        device.device_name = payload.device_name
    if payload.operating_system is not None:
        device.operating_system = payload.operating_system
    device.last_seen = datetime.now(timezone.utc)

    db.commit()
    db.refresh(device)

    log_event(
        db, EventType.device_status_changed, EventSeverity.medium,
        f"Device '{device.device_name}' trust changed: {old_trust} → {device.trust_status}",
        user_id=current_user.id, device_id=device.id,
    )

    dr = DeviceResponse.model_validate(device)
    dr.username = device.user.username if device.user else None
    return dr


@router.get("/{device_id}", response_model=DeviceResponse)
def get_device(
    device_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    if current_user.role != UserRole.admin and device.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access forbidden")
    dr = DeviceResponse.model_validate(device)
    dr.username = device.user.username if device.user else None
    return dr
