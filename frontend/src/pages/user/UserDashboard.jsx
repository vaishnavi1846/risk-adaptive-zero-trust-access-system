import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { resourcesService, accessService, devicesService } from '../../services'
import { DecisionBadge, SensitivityBadge, Loading, formatDate } from '../../components/shared'
import { Shield, CheckCircle, XCircle, AlertCircle, Lock } from 'lucide-react'

export default function UserDashboard() {
  const { user } = useAuth()
  const [resources, setResources] = useState([])
  const [recentRequests, setRecentRequests] = useState([])
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)
  const [accessResult, setAccessResult] = useState(null)
  const [requestingId, setRequestingId] = useState(null)

  useEffect(() => {
    Promise.all([
      resourcesService.list(),
      accessService.listRequests({ limit: 5 }),
      devicesService.list(),
    ]).then(([r, ar, d]) => {
      setResources(r.data)
      setRecentRequests(ar.data)
      setDevices(d.data)
    }).finally(() => setLoading(false))
  }, [])

  const handleRequestAccess = async (resource) => {
    setRequestingId(resource.id)
    setAccessResult(null)
    try {
      const primaryDevice = devices[0]
      const res = await accessService.requestAccess(resource.id, primaryDevice?.id || null, 'Normal')
      setAccessResult({ resource: resource.name, ...res.data })
      // Refresh recent requests
      const ar = await accessService.listRequests({ limit: 5 })
      setRecentRequests(ar.data)
    } catch (err) {
      setAccessResult({ error: err.response?.data?.detail || 'Request failed', resource: resource.name })
    } finally {
      setRequestingId(null)
    }
  }

  if (loading) return <Loading message="Loading your dashboard..." />

  const decisionConfig = {
    allow: { icon: CheckCircle, color: 'var(--status-allow)', title: 'Access Granted', msg: 'You have been granted access to this resource.' },
    restrict: { icon: AlertCircle, color: 'var(--status-restrict)', title: 'Additional Verification Required', msg: 'Access is temporarily restricted. Please complete step-up authentication or contact your administrator.' },
    deny: { icon: XCircle, color: 'var(--status-deny)', title: 'Access Denied', msg: 'Your access request has been denied. Please contact your security administrator if you believe this is an error.' },
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.username}</h1>
          <p className="page-subtitle">Manage your resource access and activity</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 'var(--radius-md)' }}>
          <Shield size={16} color="var(--accent-blue)" />
          <span style={{ fontSize: '0.8rem', color: 'var(--accent-blue-light)' }}>Zero Trust Active</span>
        </div>
      </div>

      {/* Access Result Modal */}
      {accessResult && (
        <div style={{ marginBottom: 24 }}>
          {accessResult.error ? (
            <div className="alert alert-error">{accessResult.error}</div>
          ) : (
            <div className={`decision-banner ${accessResult.decision}`}>
              {(() => {
                const cfg = decisionConfig[accessResult.decision] || decisionConfig.deny
                const Icon = cfg.icon
                return (
                  <>
                    <Icon size={40} color={cfg.color} />
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: cfg.color }}>{cfg.title}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', maxWidth: 400 }}>{cfg.msg}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Resource: {accessResult.resource}</div>
                    <button className="btn btn-secondary btn-sm" onClick={() => setAccessResult(null)}>Dismiss</button>
                  </>
                )
              })()}
            </div>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">My Devices</div>
          <div className="stat-value">{devices.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Resources Available</div>
          <div className="stat-value">{resources.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Recent Requests</div>
          <div className="stat-value">{recentRequests.length}</div>
        </div>
      </div>

      <div className="grid-2">
        {/* Available Resources */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Available Resources</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {resources.map(r => (
              <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Lock size={14} color="var(--text-muted)" />
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>{r.name}</div>
                    <SensitivityBadge level={r.sensitivity} />
                  </div>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => handleRequestAccess(r)}
                  disabled={requestingId === r.id}
                  id={`request-access-${r.id}`}
                >
                  {requestingId === r.id ? '...' : 'Request Access'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Access Activity</span>
          </div>
          {recentRequests.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: 20 }}>No access requests yet</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentRequests.map(r => (
                <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-primary)' }}>
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>{r.resource_name || `Resource #${r.resource_id}`}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(r.requested_at)}</div>
                  </div>
                  <DecisionBadge decision={r.decision} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
