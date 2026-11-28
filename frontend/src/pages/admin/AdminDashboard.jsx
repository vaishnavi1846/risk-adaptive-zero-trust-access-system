import { useState, useEffect } from 'react'
import { dashboardService, eventsService, accessService } from '../../services'
import { DecisionBadge, SeverityBadge, Loading, formatDate, getRiskLevel } from '../../components/shared'
import { Users, Activity, Shield, AlertTriangle, CheckCircle, XCircle, TrendingUp } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts'

const COLORS = { allow: '#10b981', restrict: '#f59e0b', deny: '#ef4444', low: '#10b981', medium: '#f59e0b', high: '#ef4444' }

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null)
  const [trends, setTrends] = useState([])
  const [distribution, setDistribution] = useState([])
  const [recentEvents, setRecentEvents] = useState([])
  const [recentRequests, setRecentRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      dashboardService.summary(),
      dashboardService.riskTrends(7),
      dashboardService.riskDistribution(),
      eventsService.list({ limit: 8 }),
      accessService.listRequests({ limit: 10 }),
    ]).then(([s, t, d, e, ar]) => {
      setSummary(s.data)
      setTrends(t.data)
      setDistribution(d.data)
      setRecentEvents(e.data)
      setRecentRequests(ar.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <Loading message="Loading security dashboard..." />

  const statCards = [
    { label: 'Total Users', value: summary?.total_users, icon: Users, color: 'var(--accent-blue)' },
    { label: 'Active Sessions', value: summary?.active_sessions, icon: Activity, color: 'var(--accent-cyan)' },
    { label: 'Access Requests', value: summary?.total_access_requests, icon: Shield, color: 'var(--accent-purple)' },
    { label: 'Allowed', value: summary?.allowed_requests, icon: CheckCircle, color: 'var(--status-allow)' },
    { label: 'Restricted', value: summary?.restricted_requests, icon: AlertTriangle, color: 'var(--status-restrict)' },
    { label: 'Denied', value: summary?.denied_requests, icon: XCircle, color: 'var(--status-deny)' },
    { label: 'High-Risk Requests', value: summary?.high_risk_requests, icon: TrendingUp, color: 'var(--status-deny)' },
  ]

  const pieData = distribution.map(d => ({
    name: d.level, value: d.count,
    color: d.level.startsWith('Low') ? COLORS.low : d.level.startsWith('Med') ? COLORS.medium : COLORS.high
  }))

  const decisionPieData = [
    { name: 'Allow', value: summary?.allowed_requests || 0, color: COLORS.allow },
    { name: 'Restrict', value: summary?.restricted_requests || 0, color: COLORS.restrict },
    { name: 'Deny', value: summary?.denied_requests || 0, color: COLORS.deny },
  ].filter(d => d.value > 0)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Security Operations Dashboard</h1>
          <p className="page-subtitle">Real-time Zero Trust monitoring and analytics</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 'var(--radius-md)' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--status-allow)', display: 'inline-block' }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--status-allow)', fontWeight: 600 }}>SYSTEM OPERATIONAL</span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="stats-grid">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div className="stat-label">{label}</div>
                <div className="stat-value" style={{ color }}>{value ?? '—'}</div>
              </div>
              <Icon size={20} color={color} style={{ opacity: 0.7 }} />
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* Risk Trend */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Risk Trend (7 Days)</span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
                <XAxis dataKey="date" stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)', borderRadius: 8 }} />
                <Line type="monotone" dataKey="avg_risk" stroke="var(--accent-blue)" strokeWidth={2} dot={{ fill: 'var(--accent-blue)' }} name="Avg Risk" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Decisions by day */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Access Decisions (7 Days)</span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-primary)" />
                <XAxis dataKey="date" stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)', borderRadius: 8 }} />
                <Legend />
                <Bar dataKey="allowed" fill={COLORS.allow} name="Allow" radius={[2, 2, 0, 0]} />
                <Bar dataKey="restricted" fill={COLORS.restrict} name="Restrict" radius={[2, 2, 0, 0]} />
                <Bar dataKey="denied" fill={COLORS.deny} name="Deny" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Pie Charts Row */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-header"><span className="card-title">Risk Distribution</span></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <PieChart width={160} height={160}>
              <Pie data={pieData} cx={75} cy={75} innerRadius={45} outerRadius={70} dataKey="value">
                {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)', borderRadius: 8 }} />
            </PieChart>
            <div style={{ flex: 1 }}>
              {distribution.map(d => (
                <div key={d.level} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{d.level}</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{d.count} ({d.percentage}%)</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Decisions Overview</span></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <PieChart width={160} height={160}>
              <Pie data={decisionPieData} cx={75} cy={75} innerRadius={45} outerRadius={70} dataKey="value">
                {decisionPieData.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-primary)', borderRadius: 8 }} />
            </PieChart>
            <div style={{ flex: 1 }}>
              {decisionPieData.map(d => (
                <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8rem' }}>
                  <span style={{ color: d.color, fontWeight: 600 }}>{d.name}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Events */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Security Events</span>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>User</th>
                  <th>Severity</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {recentEvents.map(e => (
                  <tr key={e.id}>
                    <td style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: 'var(--text-accent)' }}>{e.event_type}</td>
                    <td style={{ fontSize: '0.8rem' }}>{e.username || '—'}</td>
                    <td><SeverityBadge severity={e.severity} /></td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(e.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Access Requests */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Access Requests</span>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Resource</th>
                  <th>Score</th>
                  <th>Decision</th>
                </tr>
              </thead>
              <tbody>
                {recentRequests.map(r => {
                  const { color } = getRiskLevel(r.risk_score)
                  return (
                    <tr key={r.id}>
                      <td style={{ fontSize: '0.8rem', fontWeight: 600 }}>{r.username}</td>
                      <td style={{ fontSize: '0.8rem' }}>{r.resource_name}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', fontWeight: 700, color }}>{r.risk_score?.toFixed(1)}</td>
                      <td><DecisionBadge decision={r.decision} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
