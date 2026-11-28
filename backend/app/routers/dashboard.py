"""Dashboard router — aggregated metrics for the admin security dashboard."""
from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import require_admin
from app.models.user import User
from app.services.dashboard_service import get_summary, get_risk_trends, get_risk_distribution
from app.schemas.dashboard import DashboardSummary, RiskTrendPoint, RiskDistributionItem

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def dashboard_summary(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """High-level security overview cards for the admin dashboard."""
    return get_summary(db)


@router.get("/risk-trends", response_model=List[RiskTrendPoint])
def risk_trends(
    days: int = Query(7, ge=1, le=90),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Daily risk score averages and decision breakdowns for trend charts."""
    return get_risk_trends(db, days)


@router.get("/risk-distribution", response_model=List[RiskDistributionItem])
def risk_distribution(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Risk level distribution (low/medium/high) across all access requests."""
    return get_risk_distribution(db)
