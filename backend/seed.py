"""
Database Seed Script
====================
Creates demo users, devices, resources, policies, and example access requests
demonstrating all three Zero Trust scenarios.

Run: python seed.py
Requires: DATABASE_URL in .env or environment
"""
import sys
import os
import json
from datetime import datetime, timezone, timedelta

# Add the backend directory to sys.path so imports work
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, engine
from app.database import Base
from app.models import *
from app.core.security import hash_password
from app.risk_engine.calculator import RiskContext, calculate_risk
from app.risk_engine.policy_engine import PolicyThresholds, evaluate_policy
from app.models.access_request import AccessRequest, AccessDecision
from app.models.risk_assessment import RiskAssessment
from app.models.security_event import SecurityEvent, EventType, EventSeverity

# Create all tables
Base.metadata.create_all(bind=engine)

db = SessionLocal()

print("🌱 Starting database seed...")


def clear_existing():
    """Clear existing seed data to allow re-running."""
    db.query(SecurityEvent).delete()
    db.query(RiskAssessment).delete()
    db.query(AccessRequest).delete()
    db.query(Session).delete()
    db.query(Device).delete()
    db.query(Resource).delete()
    db.query(AccessPolicy).delete()
    db.query(User).delete()
    db.commit()
    print("  ✓ Cleared existing data")


def seed_policies():
    policy = AccessPolicy(
        name="default",
        description="Default risk threshold policy. Risk ≤29 = ALLOW, ≤59 = RESTRICT, >59 = DENY",
        allow_max_score=29.0,
        restrict_max_score=59.0,
        updated_at=datetime.now(timezone.utc),
    )
    db.add(policy)
    db.commit()
    print("  ✓ Created default access policy")
    return policy


def seed_users():
    users = {}

    admin = User(
        username="admin",
        email="admin@zerotrust.lab",
        password_hash=hash_password("Admin@1234"),
        role=UserRole.admin,
        account_status=AccountStatus.active,
        created_at=datetime.now(timezone.utc) - timedelta(days=30),
        last_login=datetime.now(timezone.utc) - timedelta(hours=1),
        failed_login_attempts=0,
    )
    db.add(admin)

    alice = User(
        username="alice",
        email="alice@zerotrust.lab",
        password_hash=hash_password("Alice@1234"),
        role=UserRole.user,
        account_status=AccountStatus.active,
        created_at=datetime.now(timezone.utc) - timedelta(days=20),
        last_login=datetime.now(timezone.utc) - timedelta(hours=3),
        failed_login_attempts=0,
    )
    db.add(alice)

    bob = User(
        username="bob",
        email="bob@zerotrust.lab",
        password_hash=hash_password("Bob@12345"),
        role=UserRole.user,
        account_status=AccountStatus.active,
        created_at=datetime.now(timezone.utc) - timedelta(days=15),
        last_login=datetime.now(timezone.utc) - timedelta(days=1),
        failed_login_attempts=2,
    )
    db.add(bob)

    db.commit()
    db.refresh(admin)
    db.refresh(alice)
    db.refresh(bob)
    print(f"  ✓ Created users: admin, alice, bob")
    return admin, alice, bob


def seed_devices(admin, alice, bob):
    devices = {}

    # Alice — trusted laptop
    alice_laptop = Device(
        user_id=alice.id,
        device_name="Alice-MacBook-Pro",
        device_type="laptop",
        operating_system="macOS 14.4",
        trust_status=TrustStatus.trusted,
        security_posture=SecurityPosture.healthy,
        registered_at=datetime.now(timezone.utc) - timedelta(days=18),
        last_seen=datetime.now(timezone.utc) - timedelta(hours=3),
    )
    db.add(alice_laptop)

    # Alice — unknown phone
    alice_phone = Device(
        user_id=alice.id,
        device_name="Alice-iPhone-15",
        device_type="mobile",
        operating_system="iOS 17.4",
        trust_status=TrustStatus.unknown,
        security_posture=SecurityPosture.unknown,
        registered_at=datetime.now(timezone.utc) - timedelta(days=2),
        last_seen=datetime.now(timezone.utc) - timedelta(hours=12),
    )
    db.add(alice_phone)

    # Bob — untrusted workstation
    bob_workstation = Device(
        user_id=bob.id,
        device_name="Bob-Windows-PC",
        device_type="workstation",
        operating_system="Windows 11",
        trust_status=TrustStatus.untrusted,
        security_posture=SecurityPosture.warning,
        registered_at=datetime.now(timezone.utc) - timedelta(days=10),
        last_seen=datetime.now(timezone.utc) - timedelta(days=1),
    )
    db.add(bob_workstation)

    # Bob — compromised device (for Scenario 3 demo)
    bob_compromised = Device(
        user_id=bob.id,
        device_name="Bob-Old-Laptop",
        device_type="laptop",
        operating_system="Windows 10 (unpatched)",
        trust_status=TrustStatus.compromised,
        security_posture=SecurityPosture.compromised,
        registered_at=datetime.now(timezone.utc) - timedelta(days=30),
        last_seen=datetime.now(timezone.utc) - timedelta(hours=2),
    )
    db.add(bob_compromised)

    # Admin workstation
    admin_device = Device(
        user_id=admin.id,
        device_name="Admin-SecureStation",
        device_type="workstation",
        operating_system="Ubuntu 24.04 LTS",
        trust_status=TrustStatus.trusted,
        security_posture=SecurityPosture.healthy,
        registered_at=datetime.now(timezone.utc) - timedelta(days=28),
        last_seen=datetime.now(timezone.utc) - timedelta(minutes=30),
    )
    db.add(admin_device)

    db.commit()
    db.refresh(alice_laptop)
    db.refresh(alice_phone)
    db.refresh(bob_workstation)
    db.refresh(bob_compromised)
    db.refresh(admin_device)
    print("  ✓ Created 5 devices with varied trust states")
    return alice_laptop, alice_phone, bob_workstation, bob_compromised, admin_device


def seed_resources():
    resources_data = [
        {
            "name": "Company Intranet Portal",
            "description": "Internal company news and announcements",
            "sensitivity": ResourceSensitivity.low,
            "resource_type": ResourceType.public,
            "required_trust_level": "untrusted",
        },
        {
            "name": "Employee HR System",
            "description": "Employee personal information and HR records",
            "sensitivity": ResourceSensitivity.medium,
            "resource_type": ResourceType.internal,
            "required_trust_level": "untrusted",
        },
        {
            "name": "Source Code Repository",
            "description": "Company proprietary source code and IP",
            "sensitivity": ResourceSensitivity.high,
            "resource_type": ResourceType.sensitive,
            "required_trust_level": "trusted",
        },
        {
            "name": "Customer Database",
            "description": "Full customer PII and transaction records",
            "sensitivity": ResourceSensitivity.high,
            "resource_type": ResourceType.sensitive,
            "required_trust_level": "trusted",
        },
        {
            "name": "Financial Systems",
            "description": "Core banking and financial transaction systems",
            "sensitivity": ResourceSensitivity.critical,
            "resource_type": ResourceType.critical,
            "required_trust_level": "trusted",
        },
        {
            "name": "Security Operations Center",
            "description": "SIEM, threat intelligence feeds, and security controls",
            "sensitivity": ResourceSensitivity.critical,
            "resource_type": ResourceType.critical,
            "required_trust_level": "trusted",
        },
    ]

    resources = []
    for rd in resources_data:
        r = Resource(**rd)
        db.add(r)
        resources.append(r)

    db.commit()
    for r in resources:
        db.refresh(r)

    print(f"  ✓ Created {len(resources)} resources (low → critical sensitivity)")
    return resources


def _create_access_request_with_risk(
    user, device, resource, location, access_hour, failed_login_attempts,
    recent_denied, trust_status_override=None, posture_override=None
):
    """Helper: run risk engine and create a persisted access request."""
    ts = trust_status_override or (device.trust_status.value if device else "unknown")
    sp = posture_override or (device.security_posture.value if device else "unknown")

    ctx = RiskContext(
        user_id=user.id,
        username=user.username,
        account_status=user.account_status.value,
        failed_login_attempts=failed_login_attempts,
        is_privileged=(user.role.value == "admin"),
        trust_status=ts,
        security_posture=sp,
        device_registered=device is not None,
        location=location,
        access_hour=access_hour,
        recent_denied_attempts=recent_denied,
        resource_sensitivity=resource.sensitivity.value,
    )

    risk_result = calculate_risk(ctx)
    policy = PolicyThresholds(allow_max_score=29.0, restrict_max_score=59.0)
    pd = evaluate_policy(risk_result, ctx, policy)

    all_reasons = pd.reasons + risk_result.reasons

    # Create session record
    sess = Session(
        user_id=user.id,
        device_id=device.id if device else None,
        ip_address="192.168.1.100",
        location=location,
        status=SessionStatus.active,
    )
    db.add(sess)
    db.flush()

    ar = AccessRequest(
        user_id=user.id,
        device_id=device.id if device else None,
        resource_id=resource.id,
        session_id=sess.id,
        decision=pd.decision,
        risk_score=risk_result.overall_score,
        reason=json.dumps(all_reasons),
        requested_at=datetime.now(timezone.utc) - timedelta(minutes=len(all_reasons)),
    )
    db.add(ar)
    db.flush()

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
    )
    db.add(assessment)

    # Security event
    if pd.decision == "allow":
        ev_type = EventType.access_allowed
        severity = EventSeverity.info
        msg = f"Access ALLOWED — {user.username} → {resource.name} (score: {risk_result.overall_score:.1f})"
    elif pd.decision == "restrict":
        ev_type = EventType.access_restricted
        severity = EventSeverity.medium
        msg = f"Access RESTRICTED — {user.username} → {resource.name} (score: {risk_result.overall_score:.1f})"
    else:
        ev_type = EventType.access_denied
        severity = EventSeverity.high
        msg = f"Access DENIED — {user.username} → {resource.name} (score: {risk_result.overall_score:.1f})"

    event = SecurityEvent(
        user_id=user.id,
        device_id=device.id if device else None,
        event_type=ev_type,
        severity=severity,
        description=msg,
        access_request_id=ar.id,
    )
    db.add(event)
    db.commit()

    return ar, risk_result, pd


def seed_access_requests(admin, alice, bob, alice_laptop, alice_phone, bob_workstation, bob_compromised, resources):
    intranet = resources[0]   # low sensitivity
    hr = resources[1]         # medium
    source_code = resources[2]  # high
    customer_db = resources[3]  # high
    financial = resources[4]  # critical
    soc = resources[5]        # critical

    print("\n  📋 Seeding demonstration scenarios:")

    # ── SCENARIO 1: Trusted Access — ALLOW ───────────────────────────────────
    ar1, rr1, pd1 = _create_access_request_with_risk(
        alice, alice_laptop, intranet,
        location="Normal", access_hour=10, failed_login_attempts=0, recent_denied=0
    )
    print(f"  ✓ Scenario 1 — Alice/trusted/normal → {intranet.name}: "
          f"score={rr1.overall_score:.1f}, decision={pd1.decision.upper()}")

    # ── SCENARIO 1b: Alice trusted → HR system ────────────────────────────────
    ar1b, rr1b, pd1b = _create_access_request_with_risk(
        alice, alice_laptop, hr,
        location="Normal", access_hour=14, failed_login_attempts=0, recent_denied=0
    )
    print(f"  ✓ Alice/trusted/normal → {hr.name}: "
          f"score={rr1b.overall_score:.1f}, decision={pd1b.decision.upper()}")

    # ── SCENARIO 2: Suspicious Context — RESTRICT ────────────────────────────
    ar2, rr2, pd2 = _create_access_request_with_risk(
        alice, alice_phone, source_code,
        location="New", access_hour=23, failed_login_attempts=1, recent_denied=0
    )
    print(f"  ✓ Scenario 2 — Alice/unknown/new-location/off-hours → {source_code.name}: "
          f"score={rr2.overall_score:.1f}, decision={pd2.decision.upper()}")

    # ── SCENARIO 2b: Bob/untrusted → sensitive ────────────────────────────────
    ar2b, rr2b, pd2b = _create_access_request_with_risk(
        bob, bob_workstation, customer_db,
        location="Normal", access_hour=9, failed_login_attempts=2, recent_denied=1
    )
    print(f"  ✓ Bob/untrusted/failed-logins → {customer_db.name}: "
          f"score={rr2b.overall_score:.1f}, decision={pd2b.decision.upper()}")

    # ── SCENARIO 3: High Risk — DENY ─────────────────────────────────────────
    ar3, rr3, pd3 = _create_access_request_with_risk(
        bob, bob_compromised, financial,
        location="Suspicious", access_hour=3, failed_login_attempts=4, recent_denied=3
    )
    print(f"  ✓ Scenario 3 — Bob/compromised/suspicious → {financial.name}: "
          f"score={rr3.overall_score:.1f}, decision={pd3.decision.upper()}")

    # ── Additional events for a richer dashboard ──────────────────────────────
    ar4, rr4, pd4 = _create_access_request_with_risk(
        bob, bob_compromised, soc,
        location="Suspicious", access_hour=2, failed_login_attempts=3, recent_denied=2
    )
    print(f"  ✓ Bob/compromised/suspicious → {soc.name}: "
          f"score={rr4.overall_score:.1f}, decision={pd4.decision.upper()}")

    ar5, rr5, pd5 = _create_access_request_with_risk(
        alice, alice_laptop, source_code,
        location="Normal", access_hour=11, failed_login_attempts=0, recent_denied=0
    )
    print(f"  ✓ Alice/trusted/normal → {source_code.name}: "
          f"score={rr5.overall_score:.1f}, decision={pd5.decision.upper()}")


def seed_login_events(admin, alice, bob):
    """Add some historic login events for the security event log."""
    events = [
        SecurityEvent(user_id=admin.id, event_type=EventType.login_success,
                      severity=EventSeverity.info, description="Admin logged in successfully",
                      ip_address="10.0.0.1",
                      created_at=datetime.now(timezone.utc) - timedelta(hours=1)),
        SecurityEvent(user_id=alice.id, event_type=EventType.login_success,
                      severity=EventSeverity.info, description="Alice logged in successfully",
                      ip_address="192.168.1.50",
                      created_at=datetime.now(timezone.utc) - timedelta(hours=3)),
        SecurityEvent(user_id=bob.id, event_type=EventType.login_failure,
                      severity=EventSeverity.medium, description="Failed login attempt for bob",
                      ip_address="203.0.113.42",
                      created_at=datetime.now(timezone.utc) - timedelta(hours=5)),
        SecurityEvent(user_id=bob.id, event_type=EventType.login_failure,
                      severity=EventSeverity.medium, description="Failed login attempt for bob (2nd)",
                      ip_address="203.0.113.42",
                      created_at=datetime.now(timezone.utc) - timedelta(hours=4, minutes=55)),
        SecurityEvent(user_id=bob.id, event_type=EventType.login_success,
                      severity=EventSeverity.info, description="Bob logged in after 2 failed attempts",
                      ip_address="203.0.113.42",
                      created_at=datetime.now(timezone.utc) - timedelta(hours=4, minutes=50)),
    ]
    for e in events:
        db.add(e)
    db.commit()
    print(f"  ✓ Created {len(events)} historic login events")


def run_seed(clear=True):
    try:
        if clear:
            clear_existing()
        seed_policies()
        admin, alice, bob = seed_users()
        alice_laptop, alice_phone, bob_workstation, bob_compromised, admin_device = seed_devices(admin, alice, bob)
        resources = seed_resources()
        seed_access_requests(admin, alice, bob, alice_laptop, alice_phone, bob_workstation, bob_compromised, resources)
        seed_login_events(admin, alice, bob)

        print("\n✅ Seed complete!")
        print("\n📋 Demo Credentials:")
        print("   Admin  : admin / Admin@1234")
        print("   Alice  : alice / Alice@1234")
        print("   Bob    : bob   / Bob@12345")
        print("\n🚀 Run the backend:  uvicorn app.main:app --reload")
        print("📖 API docs:         http://localhost:8000/docs")

    except Exception as e:
        db.rollback()
        print(f"\n❌ Seed failed: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()


if __name__ == "__main__":
    run_seed(clear=True)
