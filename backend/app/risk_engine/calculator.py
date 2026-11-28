"""
Risk Assessment Engine — Core Component

Calculates a risk score from 0–100 based on meaningful security factors.
The score is derived from weighted components, NOT random numbers.

Weight configuration is stored here and can be externalized to the database
in a future iteration for runtime tuning.
"""
from dataclasses import dataclass, field
from typing import Dict, List, Optional
from datetime import datetime, timezone


# ─── Configurable Weights ───────────────────────────────────────────────────
# Each weight represents the maximum contribution of that factor to the total score.
# Sum of weights = 100 to create a normalized 0–100 scale.
WEIGHTS = {
    "identity": 20,
    "device": 30,
    "location": 20,
    "time": 10,
    "behavior": 10,
    "resource_sensitivity": 10,
}


@dataclass
class RiskContext:
    """
    All context information needed for risk evaluation.
    The access request workflow populates this from real database data.
    The simulator populates it from the UI selection.
    """
    # Identity
    user_id: int
    username: str
    account_status: str           # active | suspended | disabled
    failed_login_attempts: int    # recent failure count
    is_privileged: bool = False   # admin account

    # Device
    trust_status: str = "unknown"        # trusted | untrusted | unknown | compromised
    security_posture: str = "unknown"    # healthy | warning | compromised | unknown
    device_registered: bool = False      # whether this device is known

    # Location
    location: str = "Normal"           # Normal | New | Suspicious

    # Time
    access_hour: Optional[int] = None  # 0–23, None = use current time

    # Behavior
    recent_denied_attempts: int = 0    # failed access requests in last session

    # Resource
    resource_sensitivity: str = "low"  # low | medium | high | critical
    required_trust_level: str = "untrusted" # minimum trust level required for access

    # Additional context
    ip_address: Optional[str] = None


@dataclass
class RiskFactorResult:
    """Result of evaluating a single risk factor."""
    raw_score: float          # 0–100 for this factor
    weighted_score: float     # raw_score * (weight/100)
    reasons: List[str] = field(default_factory=list)


@dataclass
class RiskResult:
    """Complete risk assessment result."""
    overall_score: float                      # 0–100 final score
    identity_risk: float
    device_risk: float
    location_risk: float
    time_risk: float
    behavior_risk: float
    resource_sensitivity_score: float
    reasons: List[str] = field(default_factory=list)
    factor_details: Dict = field(default_factory=dict)


def _evaluate_identity(ctx: RiskContext) -> RiskFactorResult:
    """
    Identity risk factor.
    Considers account status, failed logins, and privilege level.
    """
    score = 0.0
    reasons = []

    # Account health
    if ctx.account_status == "disabled":
        score += 80
        reasons.append("Account is disabled")
    elif ctx.account_status == "suspended":
        score += 60
        reasons.append("Account is suspended")

    # Recent failed login attempts (separate from access denials)
    if ctx.failed_login_attempts >= 3:
        score += 40
        reasons.append(f"High number of failed login attempts ({ctx.failed_login_attempts})")
    elif ctx.failed_login_attempts >= 1:
        score += 15
        reasons.append(f"Recent failed login attempts ({ctx.failed_login_attempts})")

    # Privileged account flag — higher scrutiny
    if ctx.is_privileged:
        score += 10
        reasons.append("Privileged account — elevated scrutiny applied")

    score = min(score, 100.0)
    weighted = score * (WEIGHTS["identity"] / 100)
    return RiskFactorResult(raw_score=score, weighted_score=weighted, reasons=reasons)


def _evaluate_device(ctx: RiskContext) -> RiskFactorResult:
    """
    Device risk factor.
    Trust status and security posture are the primary drivers.
    Compromised device is a hard escalation trigger.
    """
    score = 0.0
    reasons = []

    # Trust status scoring
    if ctx.trust_status == "compromised":
        score += 80
        reasons.append("Device is flagged as COMPROMISED")
    elif ctx.trust_status == "untrusted":
        score += 50
        reasons.append("Device is not trusted")
    elif ctx.trust_status == "unknown":
        score += 35
        reasons.append("Device identity is unknown")
    elif ctx.trust_status == "trusted":
        reasons.append("Device is trusted")

    # Security posture additional risk
    if ctx.security_posture == "compromised":
        score += 20
        reasons.append("Device security posture is compromised")
    elif ctx.security_posture == "warning":
        score += 10
        reasons.append("Device has security warnings")
    elif ctx.security_posture == "unknown":
        score += 5
        reasons.append("Device security posture is unknown")

    # Unregistered device
    if not ctx.device_registered:
        score += 15
        reasons.append("Device is not registered in the system")

    score = min(score, 100.0)
    weighted = score * (WEIGHTS["device"] / 100)
    return RiskFactorResult(raw_score=score, weighted_score=weighted, reasons=reasons)


def _evaluate_location(ctx: RiskContext) -> RiskFactorResult:
    """
    Location risk factor.
    Unusual or suspicious locations significantly elevate risk.
    """
    score = 0.0
    reasons = []

    if ctx.location == "Suspicious":
        score = 90
        reasons.append("Access from a suspicious/unusual geographic location")
    elif ctx.location == "New":
        score = 45
        reasons.append("Access from a new or unrecognized location")
    elif ctx.location == "Normal":
        score = 0
        reasons.append("Access from a known location")
    else:
        score = 20
        reasons.append(f"Access from an unclassified location: {ctx.location}")

    weighted = score * (WEIGHTS["location"] / 100)
    return RiskFactorResult(raw_score=score, weighted_score=weighted, reasons=reasons)


def _evaluate_time(ctx: RiskContext) -> RiskFactorResult:
    """
    Time-based risk factor.
    Off-hours access (before 08:00 or after 20:00) is treated as elevated risk.
    """
    score = 0.0
    reasons = []

    hour = ctx.access_hour
    if hour is None:
        hour = datetime.now(timezone.utc).hour

    # Business hours: 08:00–20:00 local (using UTC as approximation)
    if 8 <= hour <= 20:
        score = 0
        reasons.append(f"Access during normal business hours (hour={hour})")
    else:
        score = 70
        reasons.append(f"Access outside normal business hours (hour={hour})")

    weighted = score * (WEIGHTS["time"] / 100)
    return RiskFactorResult(raw_score=score, weighted_score=weighted, reasons=reasons)


def _evaluate_behavior(ctx: RiskContext) -> RiskFactorResult:
    """
    Behavioral/contextual risk factor.
    Considers access denial history in the current session.
    """
    score = 0.0
    reasons = []

    if ctx.recent_denied_attempts >= 3:
        score = 80
        reasons.append(f"Multiple recent access denials ({ctx.recent_denied_attempts})")
    elif ctx.recent_denied_attempts >= 1:
        score = 35
        reasons.append(f"Recent access denial(s) in session ({ctx.recent_denied_attempts})")
    else:
        reasons.append("No suspicious behavioral patterns detected")

    weighted = score * (WEIGHTS["behavior"] / 100)
    return RiskFactorResult(raw_score=score, weighted_score=weighted, reasons=reasons)


def _evaluate_resource_sensitivity(ctx: RiskContext) -> RiskFactorResult:
    """
    Resource sensitivity factor.
    More sensitive resources require stronger trust conditions,
    which elevates the marginal risk contribution.
    """
    score = 0.0
    reasons = []

    if ctx.resource_sensitivity == "critical":
        score = 90
        reasons.append("Requested resource is CRITICAL sensitivity")
    elif ctx.resource_sensitivity == "high":
        score = 60
        reasons.append("Requested resource is HIGH sensitivity")
    elif ctx.resource_sensitivity == "medium":
        score = 30
        reasons.append("Requested resource is MEDIUM sensitivity")
    elif ctx.resource_sensitivity == "low":
        score = 5
        reasons.append("Requested resource is LOW sensitivity")

    weighted = score * (WEIGHTS["resource_sensitivity"] / 100)
    return RiskFactorResult(raw_score=score, weighted_score=weighted, reasons=reasons)


def calculate_risk(ctx: RiskContext) -> RiskResult:
    """
    Main entry point for the risk engine.

    Evaluates all risk factors and combines weighted scores
    into a final 0–100 risk score.

    Architecture note: Each factor function is independent and can be
    extended or replaced without modifying the others.
    """
    identity = _evaluate_identity(ctx)
    device = _evaluate_device(ctx)
    location = _evaluate_location(ctx)
    time_factor = _evaluate_time(ctx)
    behavior = _evaluate_behavior(ctx)
    resource = _evaluate_resource_sensitivity(ctx)

    # Sum of weighted scores — naturally 0–100 because weights sum to 100
    overall = (
        identity.weighted_score
        + device.weighted_score
        + location.weighted_score
        + time_factor.weighted_score
        + behavior.weighted_score
        + resource.weighted_score
    )
    overall = round(min(max(overall, 0.0), 100.0), 2)

    all_reasons = (
        identity.reasons
        + device.reasons
        + location.reasons
        + time_factor.reasons
        + behavior.reasons
        + resource.reasons
    )

    factor_details = {
        "weights": WEIGHTS,
        "identity": {
            "raw_score": round(identity.raw_score, 2),
            "weighted_score": round(identity.weighted_score, 2),
            "reasons": identity.reasons,
        },
        "device": {
            "raw_score": round(device.raw_score, 2),
            "weighted_score": round(device.weighted_score, 2),
            "reasons": device.reasons,
        },
        "location": {
            "raw_score": round(location.raw_score, 2),
            "weighted_score": round(location.weighted_score, 2),
            "reasons": location.reasons,
        },
        "time": {
            "raw_score": round(time_factor.raw_score, 2),
            "weighted_score": round(time_factor.weighted_score, 2),
            "reasons": time_factor.reasons,
        },
        "behavior": {
            "raw_score": round(behavior.raw_score, 2),
            "weighted_score": round(behavior.weighted_score, 2),
            "reasons": behavior.reasons,
        },
        "resource_sensitivity": {
            "raw_score": round(resource.raw_score, 2),
            "weighted_score": round(resource.weighted_score, 2),
            "reasons": resource.reasons,
        },
    }

    return RiskResult(
        overall_score=overall,
        identity_risk=round(identity.weighted_score, 2),
        device_risk=round(device.weighted_score, 2),
        location_risk=round(location.weighted_score, 2),
        time_risk=round(time_factor.weighted_score, 2),
        behavior_risk=round(behavior.weighted_score, 2),
        resource_sensitivity_score=round(resource.weighted_score, 2),
        reasons=all_reasons,
        factor_details=factor_details,
    )
