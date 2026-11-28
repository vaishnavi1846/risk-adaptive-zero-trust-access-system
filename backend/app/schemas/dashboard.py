from pydantic import BaseModel
from typing import List, Dict, Any
from datetime import datetime


class DashboardSummary(BaseModel):
    total_users: int
    active_sessions: int
    total_access_requests: int
    allowed_requests: int
    restricted_requests: int
    denied_requests: int
    high_risk_requests: int  # score >= 60


class RiskTrendPoint(BaseModel):
    date: str
    avg_risk: float
    total_requests: int
    allowed: int
    restricted: int
    denied: int


class RiskDistributionItem(BaseModel):
    level: str
    count: int
    percentage: float
