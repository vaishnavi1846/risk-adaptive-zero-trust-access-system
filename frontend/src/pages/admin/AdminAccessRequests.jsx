import { useState, useEffect } from 'react'
import { accessService } from '../../services'
import { DecisionBadge, Loading, formatDate } from '../../components/shared'
import { FileText, Search, RefreshCw, Eye, X, Shield, Cpu, MapPin } from 'lucide-react'

export default function AdminAccessRequests() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedReq, setSelectedReq] = useState(null)
  const [decisionFilter, setDecisionFilter] = useState('all')

  const fetchRequests = async () => {
    try {
      setLoading(true)
      const res = await accessService.listRequests()
      setRequests(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRequests()
  }, [])

  const filteredRequests = requests.filter((r) => {
    if (decisionFilter === 'all') return true
    return r.decision === decisionFilter
  })

  if (loading) return <Loading label="Loading access request audit trail..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <FileText className="text-cyan-400" /> Continuous Access & Decision Audit Log
          </h1>
          <p className="text-slate-400 text-sm">
            Complete real-time audit trail of all access evaluation decisions and risk calculations
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={decisionFilter}
            onChange={(e) => setDecisionFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Decisions</option>
            <option value="allow">ALLOW</option>
            <option value="restrict">RESTRICT</option>
            <option value="deny">DENY</option>
          </select>

          <button
            onClick={fetchRequests}
            className="btn-secondary text-sm flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      {/* Requests Table */}
      <div className="card p-0 overflow-hidden border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/80 text-slate-400 uppercase text-xs border-b border-slate-800">
              <tr>
                <th className="px-6 py-4">Request ID</th>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Target Resource</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Decision</th>
                <th className="px-6 py-4">Risk Score</th>
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-slate-500">
                    No access requests found matching the filter.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-800/30 transition-colors font-mono">
                    <td className="px-6 py-4 font-bold text-cyan-400 text-xs">#{r.id}</td>
                    <td className="px-6 py-4 text-slate-200 font-sans">{r.user?.username || '—'}</td>
                    <td className="px-6 py-4 font-semibold text-slate-100 font-sans">
                      {r.resource?.resource_name || '—'}
                    </td>
                    <td className="px-6 py-4 text-slate-400 font-sans text-xs flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan-400" /> {r.location || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 font-sans">
                      <DecisionBadge decision={r.decision} />
                    </td>
                    <td className="px-6 py-4 font-bold">
                      <span
                        className={
                          r.risk_score >= 60
                            ? 'text-rose-400'
                            : r.risk_score >= 35
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }
                      >
                        {r.risk_score} / 100
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs font-sans">
                      {formatDate(r.timestamp)}
                    </td>
                    <td className="px-6 py-4 text-right font-sans">
                      <button
                        onClick={() => setSelectedReq(r)}
                        className="btn-secondary text-xs px-2.5 py-1 flex items-center gap-1 ml-auto"
                      >
                        <Eye className="w-3.5 h-3.5" /> Breakdown
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Breakdown Modal */}
      {selectedReq && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card max-w-xl w-full p-6 space-y-5 border border-slate-700 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Shield className="text-cyan-400" /> Access Decision Deep Inspection
                </h2>
                <p className="text-xs text-slate-400 font-mono mt-0.5">Request #{selectedReq.id}</p>
              </div>
              <button
                onClick={() => setSelectedReq(null)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs font-mono">
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-500 block">USER</span>
                <span className="text-slate-200 text-sm font-semibold">
                  {selectedReq.user?.username} ({selectedReq.user?.role})
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-500 block">RESOURCE</span>
                <span className="text-slate-200 text-sm font-semibold">
                  {selectedReq.resource?.resource_name}
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-500 block">FINAL DECISION</span>
                <div className="mt-1">
                  <DecisionBadge decision={selectedReq.decision} />
                </div>
              </div>
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-500 block">CALCULATED RISK SCORE</span>
                <span className="text-xl font-bold text-cyan-400">
                  {selectedReq.risk_score} / 100
                </span>
              </div>
            </div>

            {selectedReq.risk_assessment && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase text-slate-300 tracking-wider">
                  Risk Factor Breakdown
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Identity Risk:</span>
                    <span className="font-mono text-cyan-400">
                      {selectedReq.risk_assessment.identity_risk}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Context Risk:</span>
                    <span className="font-mono text-cyan-400">
                      {selectedReq.risk_assessment.context_risk}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Device Posture Risk:</span>
                    <span className="font-mono text-cyan-400">
                      {selectedReq.risk_assessment.device_risk}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Resource Sensitivity Risk:</span>
                    <span className="font-mono text-cyan-400">
                      {selectedReq.risk_assessment.resource_risk}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Behavioral Anomaly Risk:</span>
                    <span className="font-mono text-cyan-400">
                      {selectedReq.risk_assessment.behavioral_risk}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
