import { useState, useEffect } from 'react'
import { eventsService } from '../../services'
import { SeverityBadge, Loading, formatDate } from '../../components/shared'
import { AlertTriangle, Shield, RefreshCw, Filter, Search, Download } from 'lucide-react'

export default function AdminSecurityEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [severityFilter, setSeverityFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')

  const fetchEvents = async () => {
    try {
      setLoading(true)
      const res = await eventsService.list()
      setEvents(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEvents()
  }, [])

  const filteredEvents = events.filter((e) => {
    const matchesSev = severityFilter === 'all' || e.severity === severityFilter
    const matchesSearch =
      e.event_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.details.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesSev && matchesSearch
  })

  if (loading) return <Loading label="Loading security event logs..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <AlertTriangle className="text-cyan-400" /> Security Audit & Threat Logs
          </h1>
          <p className="text-slate-400 text-sm">
            Centralized telemetry log of security anomalies, posture failures, and policy violations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search event type or details..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-slate-200 pl-9 pr-4 py-2 rounded-lg text-sm focus:outline-none focus:border-cyan-500"
            />
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Severities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>

          <button
            onClick={fetchEvents}
            className="btn-secondary text-sm flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      {/* Events Table */}
      <div className="card p-0 overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/80 text-slate-400 uppercase text-xs border-b border-slate-800">
              <tr>
                <th className="px-6 py-4">Event ID</th>
                <th className="px-6 py-4">Severity</th>
                <th className="px-6 py-4">Event Type</th>
                <th className="px-6 py-4">User ID</th>
                <th className="px-6 py-4">Details</th>
                <th className="px-6 py-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No security events logged matching filter.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-800/30 transition-colors font-mono">
                    <td className="px-6 py-4 font-bold text-cyan-400 text-xs">#{e.id}</td>
                    <td className="px-6 py-4 font-sans">
                      <SeverityBadge severity={e.severity} />
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-200 font-sans">
                      {e.event_type}
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs">
                      {e.user_id ? `User #${e.user_id}` : 'System'}
                    </td>
                    <td className="px-6 py-4 text-slate-300 font-sans text-xs max-w-md truncate">
                      {e.details}
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs font-sans">
                      {formatDate(e.timestamp)}
                    </td>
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
