import { useState, useEffect } from 'react'
import { devicesService } from '../../services'
import { TrustBadge, Loading, formatDate } from '../../components/shared'
import { Monitor, Plus } from 'lucide-react'

export default function UserDevices() {
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ device_name: '', device_type: 'laptop', operating_system: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = () => devicesService.list().then(r => setDevices(r.data)).finally(() => setLoading(false))
  useEffect(() => { load() }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await devicesService.create({ ...form, trust_status: 'unknown', security_posture: 'unknown' })
      setShowForm(false)
      setForm({ device_name: '', device_type: 'laptop', operating_system: '' })
      load()
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to register device')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Devices</h1>
          <p className="page-subtitle">Registered devices and their security status</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <Plus size={16} /> Register Device
        </button>
      </div>

      {showForm && (
        <div className="card mb-4" style={{ maxWidth: 450, marginBottom: 20 }}>
          <div className="card-header"><span className="card-title">Register New Device</span></div>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleAdd}>
            <div className="form-group">
              <label className="form-label">Device Name</label>
              <input className="form-input" value={form.device_name} onChange={e => setForm(f => ({ ...f, device_name: e.target.value }))} placeholder="My Laptop" required />
            </div>
            <div className="form-group">
              <label className="form-label">Device Type</label>
              <select className="form-select" value={form.device_type} onChange={e => setForm(f => ({ ...f, device_type: e.target.value }))}>
                {['laptop', 'desktop', 'workstation', 'mobile', 'tablet'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Operating System</label>
              <input className="form-input" value={form.operating_system} onChange={e => setForm(f => ({ ...f, operating_system: e.target.value }))} placeholder="Windows 11 / macOS 14 / Ubuntu 24" required />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary btn-sm" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Register'}</button>
              <button className="btn btn-secondary btn-sm" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Device Name</th>
                <th>Type</th>
                <th>OS</th>
                <th>Trust Status</th>
                <th>Last Seen</th>
                <th>Registered</th>
              </tr>
            </thead>
            <tbody>
              {devices.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No devices registered</td></tr>
              ) : (
                devices.map(d => (
                  <tr key={d.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Monitor size={14} />{d.device_name}</div>
                    </td>
                    <td>{d.device_type}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{d.operating_system}</td>
                    <td><TrustBadge status={d.trust_status} /></td>
                    <td style={{ fontSize: '0.8rem' }}>{formatDate(d.last_seen)}</td>
                    <td style={{ fontSize: '0.8rem' }}>{formatDate(d.registered_at)}</td>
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
