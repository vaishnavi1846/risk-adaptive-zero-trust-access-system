import { useState, useEffect } from 'react'
import { accessService } from '../../services'
import { DecisionBadge, Loading, formatDate } from '../../components/shared'

export default function UserAccessHistory() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    accessService.listRequests({ limit: 50 })
      .then(r => setRequests(r.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loading />

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Access History</h1>
          <p className="page-subtitle">Your recent resource access requests</p>
        </div>
      </div>

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Resource</th>
                <th>Device</th>
                <th>Decision</th>
                <th>Requested</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No access requests found</td></tr>
              ) : (
                requests.map(r => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{r.resource_name || `Resource #${r.resource_id}`}</td>
                    <td style={{ fontSize: '0.8rem' }}>{r.device_name || '—'}</td>
                    <td><DecisionBadge decision={r.decision} /></td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{formatDate(r.requested_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
