"""
Access Request Service — orchestrates the complete Zero Trust access workflow.

Flow:
  1. Collect context from DB (user, device, session, resource)
  2. Build RiskContext
  3. Run risk engine → RiskResult
  4. Run policy engine → PolicyDecision
  5. Persist AccessRequest + RiskAssessment
  6. Emit SecurityEvent
  7. Return decision to caller
"""
import json
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.orm import Session

from app.models.user import User, AccountStatus
from app.models.device import Device, TrustStatus, SecurityPosture
from app.models.resource import Resource
from app.models.session import Session as DBSession
from app.models.access_request import AccessRequest, AccessDecision
from app.models.risk_assessment import RiskAssessment
from app.models.policy import AccessPolicy
from app.models.security_event import EventType, EventSeverity

from app.risk_engine.calculator import RiskContext, calculate_risk
from app.risk_engine.policy_engine import PolicyThresholds, evaluate_policy
from app.services.event_service import log_event


def _get_policy_thresholds(db: Session) -> PolicyThresholds:
    """Load risk thresholds from the database; fall back to defaults."""
    policy = db.query(AccessPolicy).filter(AccessPolicy.name == "default").first()
    if policy:
        return PolicyThresholds(
            allow_max_score=policy.allow_max_score,
            restrict_max_score=policy.restrict_max_score,
        )
    return PolicyThresholds()


def process_access_request(
    db: Session,
    user: User,
    resource_id: int,
    device_id: Optional[int] = None,
    session_id: Optional[int] = None,
    location: str = "Normal",
    ip_address: Optional[str] = None,
) -> AccessRequest:
    """
    Full access request pipeline for real user requests.
    Gathers context from the database and invokes the risk + policy engines.
    """
    # ── Fetch resource ────────────────────────────────────────────────────────
    resource = db.query(Resource).filter(Resource.id == resource_id).first()
    if not resource:
        raise ValueError(f"Resource {resource_id} not found")

    # ── Fetch device ──────────────────────────────────────────────────────────
    device: Optional[Device] = None
    if device_id:
        device = db.query(Device).filter(
            Device.id == device_id, Device.user_id == user.id
        ).first()

    # ── Count recent denied access requests (behavioral signal) ──────────────
    recent_denied = (
        db.query(AccessRequest)
        .filter(
            AccessRequest.user_id == user.id,
            AccessRequest.decision == AccessDecision.deny,
        )
        .count()
    )

    # ── Build risk context ────────────────────────────────────────────────────
    ctx = RiskContext(
        user_id=user.id,
        username=user.username,
        account_status=user.account_status.value if hasattr(user.account_status, 'value') else str(user.account_status),
        failed_login_attempts=user.failed_login_attempts,
        is_privileged=(str(user.role) in ("admin", "UserRole.admin")),
        trust_status=device.trust_status.value if device and hasattr(device.trust_status, 'value') else (str(device.trust_status) if device else "unknown"),
        security_posture=device.security_posture.value if device and hasattr(device.security_posture, 'value') else (str(device.security_posture) if device else "unknown"),
        device_registered=device is not None,
        location=location,
        access_hour=datetime.now(timezone.utc).hour,
        recent_denied_attempts=min(recent_denied, 5),
        resource_sensitivity=resource.sensitivity.value if hasattr(resource.sensitivity, 'value') else str(resource.sensitivity),
        required_trust_level=resource.required_trust_level,
        ip_address=ip_address,
    )

    return _run_pipeline(db, user, device, resource, session_id, ctx, ip_address)


def process_simulator_request(
    db: Session,
    simulator_user_id: int,
    trust_status: str,
    security_posture: str,
    location: str,
    access_hour: int,
    resource_sensitivity: str,
    failed_login_attempts: int,
    recent_denied_attempts: int,
    resource_id: Optional[int] = None,
    device_id: Optional[int] = None,
) -> dict:
    """
    Simulator path — used by the admin scenario simulator.
    Does NOT create a real AccessRequest. Runs the engines and returns results.
    """
    user = db.query(User).filter(User.id == simulator_user_id).first()
    if not user:
        raise ValueError("Simulator user not found")

    resource = None
    if resource_id:
        resource = db.query(Resource).filter(Resource.id == resource_id).first()
    resource_sens = resource_sensitivity

    ctx = RiskContext(
        user_id=user.id,
        username=user.username,
        account_status=user.account_status.value if hasattr(user.account_status, 'value') else str(user.account_status),
        failed_login_attempts=failed_login_attempts,
        is_privileged=False,
        trust_status=trust_status,
        security_posture=security_posture,
        device_registered=(trust_status != "unknown"),
        location=location,
        access_hour=access_hour,
        recent_denied_attempts=recent_denied_attempts,
        resource_sensitivity=resource_sens,
        required_trust_level=resource.required_trust_level if resource else "untrusted",
        ip_address=None,
    )

    risk_result = calculate_risk(ctx)
    thresholds = _get_policy_thresholds(db)
    policy_decision = evaluate_policy(risk_result, ctx, thresholds)

    # Persist as a real access request so events show on dashboard
    resource_obj = resource or db.query(Resource).first()
    device_obj = None
    if device_id:
        device_obj = db.query(Device).filter(Device.id == device_id).first()

    if resource_obj:
        ar = _persist_access_request(db, user, device_obj, resource_obj, None, risk_result, policy_decision, ctx)
        _emit_access_event(db, ar, user, device_obj, risk_result, policy_decision)

    return {
        "risk_result": risk_result,
        "policy_decision": policy_decision,
        "context": ctx,
        "thresholds": thresholds,
    }


def _run_pipeline(
    db: Session,
    user: User,
    device: Optional[Device],
    resource: Resource,
    session_id: Optional[int],
    ctx: RiskContext,
    ip_address: Optional[str],
) -> AccessRequest:
    """Internal pipeline runner shared by real and simulator paths."""
    risk_result = calculate_risk(ctx)
    thresholds = _get_policy_thresholds(db)
    policy_decision = evaluate_policy(risk_result, ctx, thresholds)

    ar = _persist_access_request(db, user, device, resource, session_id, risk_result, policy_decision, ctx)
    _emit_access_event(db, ar, user, device, risk_result, policy_decision)
    return ar


def _persist_access_request(
    db, user, device, resource, session_id, risk_result, policy_decision, ctx
) -> AccessRequest:
    """Write AccessRequest + RiskAssessment to DB."""
    all_reasons = policy_decision.reasons + risk_result.reasons
    ar = AccessRequest(
        user_id=user.id,
        device_id=device.id if device else None,
        resource_id=resource.id,
        session_id=session_id,
        decision=policy_decision.decision,
        risk_score=risk_result.overall_score,
        reason=json.dumps(all_reasons),
        requested_at=datetime.now(timezone.utc),
    )
    db.add(ar)
    db.flush()  # get ar.id before creating assessment

    assessment = RiskAssessment(
        access_request_id=ar.id,
        overall_score=risk_result.overall_score,
        identity_risk=risk_result.identity_risk,
        device_risk=risk_result.device_risk,
        location_risk=risk_result.location_risk,
        time_risk=risk_result.time_risk,
        behavior_risk=risk_result.behavior_risk,
        resource_sensitivity_score=risk_result.resource_sensitivity_score,
        factor_details=json.dumps(risk_result.factor_details),
        calculated_at=datetime.now(timezone.utc),
    )
    db.add(assessment)
    db.commit()
    db.refresh(ar)
    return ar


def _emit_access_event(db, ar, user, device, risk_result, policy_decision):
    """Emit appropriate security events based on the access decision."""
    decision = policy_decision.decision

    if decision == "allow":
        log_event(
            db,
            EventType.access_allowed,
            EventSeverity.info,
            f"Access ALLOWED for {user.username} — risk score {risk_result.overall_score:.1f}",
            user_id=user.id,
            device_id=device.id if device else None,
            access_request_id=ar.id,
        )
    elif decision == "restrict":
        log_event(
            db,
            EventType.access_restricted,
            EventSeverity.medium,
            f"Access RESTRICTED for {user.username} — step-up auth required — risk score {risk_result.overall_score:.1f}",
            user_id=user.id,
            device_id=device.id if device else None,
            access_request_id=ar.id,
        )
    else:
        log_event(
            db,
            EventType.access_denied,
            EventSeverity.high,
            f"Access DENIED for {user.username} — risk score {risk_result.overall_score:.1f}",
            user_id=user.id,
            device_id=device.id if device else None,
            access_request_id=ar.id,
        )
        if risk_result.overall_score >= 70:
            log_event(
                db,
                EventType.high_risk_detected,
                EventSeverity.critical,
                f"HIGH-RISK access attempt by {user.username} — score {risk_result.overall_score:.1f}",
                user_id=user.id,
                device_id=device.id if device else None,
                access_request_id=ar.id,
            )
