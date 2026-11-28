import { useState, useEffect } from 'react'
import { resourcesService } from '../../services'
import { SensitivityBadge, Loading } from '../../components/shared'
import { Database, Plus, Server, Check } from 'lucide-react'

export default function AdminResources() {
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    sensitivity: 'medium',
    resource_type: 'internal',
    required_trust_level: 'untrusted',
  })

  const fetchResources = async () => {
    try {
      setLoading(true)
      const res = await resourcesService.list()
      setResources(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchResources()
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await resourcesService.create(formData)
      setShowModal(false)
      setFormData({
        name: '',
        description: '',
        sensitivity: 'medium',
        resource_type: 'internal',
        required_trust_level: 'untrusted',
      })
      fetchResources()
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to create resource')
    }
  }

  if (loading) return <Loading message="Loading protected resource registry..." />

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Database className="text-cyan-400" /> Protected Resources Registry
          </h1>
          <p className="text-slate-400 text-sm">
            Define system assets, classifications, sensitivity scores, and risk tolerances
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="btn-primary text-sm flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Protected Resource
        </button>
      </div>

      {/* Resource Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {resources.map((r) => (
          <div key={r.id} className="card p-5 space-y-4 hover:border-slate-700 transition-all">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold text-slate-100 text-lg">{r.name}</h3>
                <p className="text-xs text-slate-400 mt-1">{r.description || 'No description'}</p>
              </div>
              <SensitivityBadge level={r.sensitivity} />
            </div>

            <div className="bg-slate-950/60 p-3.5 rounded-lg border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Resource Type:</span>
                <span className="font-semibold text-slate-200 capitalize">{r.resource_type}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Required Trust Level:</span>
                <span className="font-semibold text-slate-200 capitalize">{r.required_trust_level}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Resource Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card max-w-md w-full p-6 space-y-5 border border-slate-700 shadow-2xl">
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <Server className="text-cyan-400" /> New Protected Resource
            </h2>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                  Resource Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AWS Core Database"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                  Description
                </label>
                <textarea
                  placeholder="Describe resource function & sensitivity..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-cyan-500 h-20"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                    Sensitivity
                  </label>
                  <select
                    value={formData.sensitivity}
                    onChange={(e) => setFormData({ ...formData, sensitivity: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-cyan-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                    Resource Type
                  </label>
                  <select
                    value={formData.resource_type}
                    onChange={(e) => setFormData({ ...formData, resource_type: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-cyan-500"
                  >
                    <option value="public">Public</option>
                    <option value="internal">Internal</option>
                    <option value="sensitive">Sensitive</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                  Min Device Trust Required
                </label>
                <select
                  value={formData.required_trust_level}
                  onChange={(e) => setFormData({ ...formData, required_trust_level: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-cyan-500"
                >
                  <option value="untrusted">Untrusted OK</option>
                  <option value="trusted">Trusted Only</option>
                  <option value="compromised">Even Compromised (Not recommended)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary text-sm flex items-center gap-1.5">
                  <Check className="w-4 h-4" /> Save Resource
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
