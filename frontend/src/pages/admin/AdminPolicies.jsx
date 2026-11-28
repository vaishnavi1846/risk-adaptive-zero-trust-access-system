import { useState, useEffect } from 'react'
import { policiesService } from '../../services'
import { Loading } from '../../components/shared'
import { Settings, Save, CheckCircle, ShieldAlert, Sliders } from 'lucide-react'

export default function AdminPolicies() {
  const [policies, setPolicies] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [editValues, setEditValues] = useState({})

  const fetchPolicies = async () => {
    try {
      setLoading(true)
      const res = await policiesService.list()
      setPolicies(res.data)
      // Initialize edit values
      const initial = {}
      res.data.forEach((p) => {
        initial[p.id] = p.policy_value
      })
      setEditValues(initial)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPolicies()
  }, [])

  const handleSave = async (policyId) => {
    try {
      setSavingId(policyId)
      await policiesService.update(policyId, { policy_value: editValues[policyId] })
      fetchPolicies()
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update policy parameter')
    } finally {
      setSavingId(null)
    }
  }

  if (loading) return <Loading label="Loading dynamic Zero-Trust policies..." />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <Sliders className="text-cyan-400" /> Adaptive Policy & Decision Thresholds
        </h1>
        <p className="text-slate-400 text-sm">
          Tune Zero-Trust access thresholds, MFA triggers, restrict risk ceilings, and baseline algorithms
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {policies.map((p) => (
          <div key={p.id} className="card p-6 space-y-4 hover:border-slate-700 transition-all">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold text-slate-100 text-base font-mono">{p.policy_name}</h3>
                <p className="text-xs text-slate-400 mt-1">{p.description}</p>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-slate-400">Current Value:</span>
                <span className="text-cyan-400 font-bold">{p.policy_value}</span>
              </div>

              <div className="flex gap-3 items-center">
                <input
                  type="text"
                  value={editValues[p.id] ?? p.policy_value}
                  onChange={(e) => setEditValues({ ...editValues, [p.id]: e.target.value })}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-100 text-sm font-mono focus:outline-none focus:border-cyan-500"
                />
                <button
                  onClick={() => handleSave(p.id)}
                  disabled={savingId === p.id}
                  className="btn-primary text-xs px-3 py-2 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingId === p.id ? 'Saving...' : 'Update'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
