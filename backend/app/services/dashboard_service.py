"""Dashboard aggregation service."""
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from sqlalchemy import func, cast, Date
from app.models.access_request import AccessRequest, AccessDecision
from app.models.session import Session as DBSession, SessionStatus
from app.models.user import User
from app.models.risk_assessment import RiskAssessment
from app.schemas.dashboard import DashboardSummary, RiskTrendPoint, RiskDistributionItem


def get_summary(db: Session) -> DashboardSummary:
    total_users = db.query(User).count()
    active_sessions = db.query(DBSession).filter(DBSession.status == SessionStatus.active).count()
    total_ar = db.query(AccessRequest).count()
    allowed = db.query(AccessRequest).filter(AccessRequest.decision == AccessDecision.allow).count()
    restricted = db.query(AccessRequest).filter(AccessRequest.decision == AccessDecision.restrict).count()
    denied = db.query(AccessRequest).filter(AccessRequest.decision == AccessDecision.deny).count()
    high_risk = db.query(AccessRequest).filter(AccessRequest.risk_score >= 60).count()

    return DashboardSummary(
        total_users=total_users,
        active_sessions=active_sessions,
        total_access_requests=total_ar,
        allowed_requests=allowed,
        restricted_requests=restricted,
        denied_requests=denied,
        high_risk_requests=high_risk,
    )


def get_risk_trends(db: Session, days: int = 7) -> list:
    """Return daily risk averages and decision counts for the last N days."""
    since = datetime.now(timezone.utc) - timedelta(days=days)
    requests = (
        db.query(AccessRequest)
        .filter(AccessRequest.requested_at >= since)
        .all()
    )

    # Group by date
    from collections import defaultdict
    day_map: dict = defaultdict(lambda: {"scores": [], "allow": 0, "restrict": 0, "deny": 0})
    for ar in requests:
        d = ar.requested_at.strftime("%Y-%m-%d")
        day_map[d]["scores"].append(ar.risk_score)
        day_map[d][ar.decision.value if hasattr(ar.decision, 'value') else ar.decision] += 1

    result = []
    for day_str, data in sorted(day_map.items()):
        scores = data["scores"]
        result.append(RiskTrendPoint(
            date=day_str,
            avg_risk=round(sum(scores) / len(scores), 2) if scores else 0.0,
            total_requests=len(scores),
            allowed=data["allow"],
            restricted=data["restrict"],
            denied=data["deny"],
        ))
    return result


def get_risk_distribution(db: Session) -> list:
    total = db.query(AccessRequest).count()
    if total == 0:
        return []

    low = db.query(AccessRequest).filter(AccessRequest.risk_score < 30).count()
    medium = db.query(AccessRequest).filter(
        AccessRequest.risk_score >= 30, AccessRequest.risk_score < 60
    ).count()
    high = db.query(AccessRequest).filter(AccessRequest.risk_score >= 60).count()

    return [
        RiskDistributionItem(level="Low (0–29)", count=low, percentage=round(low / total * 100, 1)),
        RiskDistributionItem(level="Medium (30–59)", count=medium, percentage=round(medium / total * 100, 1)),
        RiskDistributionItem(level="High (60–100)", count=high, percentage=round(high / total * 100, 1)),
    ]
