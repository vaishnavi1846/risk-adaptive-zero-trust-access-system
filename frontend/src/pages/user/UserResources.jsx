import { useState, useEffect } from 'react'
import { resourcesService, accessService, devicesService } from '../../services'
import { SensitivityBadge, DecisionBadge, Loading } from '../../components/shared'
import { Lock, CheckCircle, XCircle, AlertCircle } from 'lucide-react'

export default function UserResources() {
  const [resources, setResources] = useState([])
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)
  const [result, setResult] = useState(null)
  const [requestingId, setRequestingId] = useState(null)

  useEffect(() => {
    Promise.all([resourcesService.list(), devicesService.list()])
      .then(([r, d]) => { setResources(r.data); setDevices(d.data) })
      .finally(() => setLoading(false))
  }, [])

  const handleRequest = async (resource) => {
    setRequestingId(resource.id)
    setResult(null)
    try {
      const dev = devices[0]
      const res = await accessService.requestAccess(resource.id, dev?.id || null, 'Normal')
      setResult({ resource: resource.name, ...res.data })
    } catch (err) {
      setResult({ error: err.response?.data?.detail || 'Failed', resource: resource.name })
    } finally {
      setRequestingId(null)
    }
  }

  if (loading) return <Loading />

  const icons = { allow: CheckCircle, restrict: AlertCircle, deny: XCircle }
  const colors = { allow: 'var(--status-allow)', restrict: 'var(--status-restrict)', deny: 'var(--status-deny)' }
  const messages = {
    allow: 'Access Granted — you may proceed.',
    restrict: 'Additional Verification Required — contact your administrator.',
    deny: 'Access Denied — you do not have permission for this resource.',
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Available Resources</h1>
          <p className="page-subtitle">Request access to organizational resources</p>
        </div>
      </div>

      {result && (
        <div className={`decision-banner ${result.decision || 'deny'}`} style={{ marginBottom: 20 }}>
          {result.error ? (
            <div style={{ color: 'var(--status-deny)' }}>{result.error}</div>
          ) : (
            <>
              {(() => { const Icon = icons[result.decision]; return <Icon size={36} color={colors[result.decision]} /> })()}
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: colors[result.decision] }}>{result.resource}</div>
              <div style={{ color: 'var(--text-secondary)' }}>{messages[result.decision]}</div>
            </>
          )}
          <button className="btn btn-secondary btn-sm" onClick={() => setResult(null)}>Dismiss</button>
        </div>
      )}

      <div className="grid-auto">
        {resources.map(r => (
          <div key={r.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--bg-secondary)', border: '1px solid var(--border-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Lock size={16} color="var(--accent-blue)" />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{r.name}</div>
                <SensitivityBadge level={r.sensitivity} />
              </div>
            </div>
            {r.description && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{r.description}</p>}
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Type: {r.resource_type}</div>
            <button
              id={`resource-request-${r.id}`}
              className="btn btn-primary"
              onClick={() => handleRequest(r)}
              disabled={requestingId === r.id}
              style={{ marginTop: 'auto' }}
            >
              {requestingId === r.id ? 'Evaluating...' : 'Request Access'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
