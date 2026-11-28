"""
Policy Decision Engine

Converts a risk score + hard security conditions into an access decision.

Design philosophy:
  1. Hard rules override the numeric score (e.g. compromised device ALWAYS denies)
  2. Configurable thresholds determine the three decision zones
  3. The policy engine reads thresholds from the database but falls back to
     defaults if no policy is configured.

This separation ensures the risk engine (scoring) and policy engine (deciding)
remain independently maintainable.
"""
from dataclasses import dataclass
from typing import List, Optional
from app.risk_engine.calculator import RiskResult, RiskContext
from app.models.access_request import AccessDecision


@dataclass
class PolicyThresholds:
    allow_max_score: float = 29.0
    restrict_max_score: float = 59.0


@dataclass
class PolicyDecision:
    decision: str                    # allow | restrict | deny
    reasons: List[str]
    hard_rule_applied: bool = False


def evaluate_policy(
    risk_result: RiskResult,
    ctx: RiskContext,
    thresholds: Optional[PolicyThresholds] = None,
) -> PolicyDecision:
    """
    Evaluate the access policy and return a decision.

    Hard security rules are applied first, before the numeric threshold check.
    This prevents a low-risk-score loophole for clearly dangerous conditions.
    """
    if thresholds is None:
        thresholds = PolicyThresholds()

    hard_deny_reasons = []

    # ── Hard Rule 1: Compromised device ─────────────────────────────────────
    if ctx.trust_status == "compromised":
        hard_deny_reasons.append("Compromised device — access unconditionally denied")

    # ── Hard Rule 2: Compromised security posture ────────────────────────────
    if ctx.security_posture == "compromised":
        hard_deny_reasons.append("Device security posture is compromised — access denied")

    # ── Hard Rule 3: Disabled/suspended account ──────────────────────────────
    if ctx.account_status in ("disabled", "suspended"):
        hard_deny_reasons.append(
            f"Account is {ctx.account_status} — access denied"
        )

    # ── Hard Rule 4: Excessive failed logins ─────────────────────────────────
    if ctx.failed_login_attempts >= 5:
        hard_deny_reasons.append(
            f"Account has {ctx.failed_login_attempts} consecutive failed logins — locked out"
        )

    # ── Hard Rule 5: Resource Trust Level Requirement ────────────────────────
    if ctx.required_trust_level == "trusted" and ctx.trust_status != "trusted":
        hard_deny_reasons.append(
            f"Resource requires a trusted device, but device is {ctx.trust_status} — access denied"
        )

    if hard_deny_reasons:
        return PolicyDecision(
            decision=AccessDecision.deny.value,
            reasons=hard_deny_reasons,
            hard_rule_applied=True,
        )

    # ── Threshold-based decision ──────────────────────────────────────────────
    score = risk_result.overall_score

    if score <= thresholds.allow_max_score:
        return PolicyDecision(
            decision=AccessDecision.allow.value,
            reasons=[f"Risk score {score:.1f} is within the ALLOW threshold (≤{thresholds.allow_max_score})"],
            hard_rule_applied=False,
        )
    elif score <= thresholds.restrict_max_score:
        return PolicyDecision(
            decision=AccessDecision.restrict.value,
            reasons=[
                f"Risk score {score:.1f} exceeds ALLOW threshold ({thresholds.allow_max_score}) — step-up authentication required",
                "Access granted with restrictions pending additional verification",
            ],
            hard_rule_applied=False,
        )
    else:
        return PolicyDecision(
            decision=AccessDecision.deny.value,
            reasons=[
                f"Risk score {score:.1f} exceeds DENY threshold ({thresholds.restrict_max_score}) — access denied",
                "One or more high-risk factors triggered the denial policy",
            ],
            hard_rule_applied=False,
        )
