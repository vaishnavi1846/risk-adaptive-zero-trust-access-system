import { useState, useEffect } from 'react'
import { devicesService } from '../../services'
import { TrustBadge, Loading, formatDate } from '../../components/shared'
import { Monitor, Shield, CheckCircle, AlertTriangle, XCircle, Search, Cpu, RefreshCw } from 'lucide-react'

export default function AdminDevices() {
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const fetchDevices = async () => {
    try {
      setLoading(true)
      const res = await devicesService.list()
      setDevices(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDevices()
  }, [])

  const handleUpdateTrust = async (deviceId, newStatus) => {
    try {
      await devicesService.update(deviceId, { trust_status: newStatus })
      fetchDevices()
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update device trust status')
    }
  }

  const handleUpdatePosture = async (deviceId, newPosture) => {
    try {
      await devicesService.update(deviceId, { security_posture: newPosture })
      fetchDevices()
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update device security posture')
    }
  }

  const filteredDevices = devices.filter((d) => {
    const matchesSearch =
      d.device_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (d.username && d.username.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesStatus = statusFilter === 'all' || d.trust_status === statusFilter
    return matchesSearch && matchesStatus
  })

  if (loading) return <Loading message="Loading device inventory..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Monitor className="text-cyan-400" /> Endpoint & Device Inventory
          </h1>
          <p className="text-slate-400 text-sm">
            Monitor endpoint security posture and trust authorization
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search device or user..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-slate-200 pl-9 pr-4 py-2 rounded-lg text-sm focus:outline-none focus:border-cyan-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Statuses</option>
            <option value="trusted">Trusted</option>
            <option value="untrusted">Untrusted</option>
            <option value="unknown">Unknown</option>
            <option value="compromised">Compromised</option>
          </select>
          <button
            onClick={fetchDevices}
            className="btn-secondary text-sm flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      {/* Devices Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDevices.length === 0 ? (
          <div className="col-span-full card p-8 text-center text-slate-500">
            No devices found matching criteria.
          </div>
        ) : (
          filteredDevices.map((d) => {
            return (
              <div
                key={d.id}
                className="card p-5 space-y-4 hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-slate-100 flex items-center gap-2 text-base">
                        <Cpu className="w-4 h-4 text-cyan-400" /> {d.device_name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Owned by: <span className="font-semibold text-slate-200">{d.username || `User #${d.user_id}`}</span>
                      </p>
                    </div>
                    <TrustBadge status={d.trust_status} />
                  </div>

                  {/* Device info */}
                  <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800/80 space-y-2 text-xs font-mono">
                    <div className="flex justify-between text-slate-400">
                      <span>Type:</span>
                      <span className="text-slate-200 uppercase">{d.device_type}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>OS:</span>
                      <span className="text-slate-200">{d.operating_system}</span>
                    </div>
                    <div className="flex justify-between text-slate-400 items-center">
                      <span>Security Posture:</span>
                      <select
                        value={d.security_posture}
                        onChange={(e) => handleUpdatePosture(d.id, e.target.value)}
                        className={`font-bold bg-transparent border-none focus:ring-0 ${
                          d.security_posture === 'healthy'
                            ? 'text-emerald-400'
                            : d.security_posture === 'warning'
                            ? 'text-amber-400'
                            : d.security_posture === 'compromised'
                            ? 'text-rose-400'
                            : 'text-slate-400'
                        } cursor-pointer text-right p-0 uppercase text-xs`}
                      >
                        <option className="bg-slate-900 text-emerald-400" value="healthy">Healthy</option>
                        <option className="bg-slate-900 text-amber-400" value="warning">Warning</option>
                        <option className="bg-slate-900 text-rose-400" value="compromised">Compromised</option>
                        <option className="bg-slate-900 text-slate-400" value="unknown">Unknown</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-3 text-[11px] text-slate-500 space-y-1">
                    <div>Registered: {formatDate(d.registered_at)}</div>
                    <div>Last Seen: {formatDate(d.last_seen)}</div>
                  </div>
                </div>

                {/* Status Action Buttons */}
                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleUpdateTrust(d.id, 'trusted')}
                    disabled={d.trust_status === 'trusted'}
                    className="px-2.5 py-1 text-xs rounded bg-emerald-950/60 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 disabled:opacity-40 transition-colors"
                  >
                    Trust
                  </button>
                  <button
                    onClick={() => handleUpdateTrust(d.id, 'untrusted')}
                    disabled={d.trust_status === 'untrusted'}
                    className="px-2.5 py-1 text-xs rounded bg-amber-950/60 hover:bg-amber-900 text-amber-300 border border-amber-800 disabled:opacity-40 transition-colors"
                  >
                    Untrust
                  </button>
                  <button
                    onClick={() => handleUpdateTrust(d.id, 'compromised')}
                    disabled={d.trust_status === 'compromised'}
                    className="px-2.5 py-1 text-xs rounded bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800 disabled:opacity-40 transition-colors"
                  >
                    Mark Compromised
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
