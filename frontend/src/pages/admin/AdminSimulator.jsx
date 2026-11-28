import { useState, useEffect } from 'react'
import { resourcesService, devicesService, usersService, riskService } from '../../services'
import { DecisionBadge, Loading, RiskGauge, RiskFactorBar } from '../../components/shared'
import { FlaskConical, Play, ShieldCheck, Cpu } from 'lucide-react'

export default function AdminSimulator() {
  const [users, setUsers] = useState([])
  const [devices, setDevices] = useState([])
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [evaluating, setEvaluating] = useState(false)
  const [result, setResult] = useState(null)

  // Simulation parameters state
  const [simState, setSimState] = useState({
    user_id: '',
    resource_id: '',
    device_id: '',
    location: 'Corporate HQ (Trusted)',
    access_hour: 14, // 2 PM
    failed_login_attempts: 0,
    recent_denied_attempts: 0,
    trust_status: 'unknown',
    security_posture: 'unknown',
    resource_sensitivity: 'low',
  })

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const [uRes, dRes, rRes] = await Promise.all([
          usersService.list(),
          devicesService.list(),
          resourcesService.list(),
        ])
        setUsers(uRes.data)
        setDevices(dRes.data)
        setResources(rRes.data)

        if (uRes.data.length > 0) setSimState((prev) => ({ ...prev, user_id: uRes.data[0].id }))
        if (dRes.data.length > 0) setSimState((prev) => ({ ...prev, device_id: dRes.data[0].id, trust_status: dRes.data[0].trust_status, security_posture: dRes.data[0].security_posture }))
        if (rRes.data.length > 0) setSimState((prev) => ({ ...prev, resource_id: rRes.data[0].id, resource_sensitivity: rRes.data[0].sensitivity }))
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const handleDeviceChange = (e) => {
    const deviceId = e.target.value
    const device = devices.find(d => d.id === parseInt(deviceId))
    setSimState(prev => ({
      ...prev,
      device_id: deviceId,
      trust_status: device?.trust_status || 'unknown',
      security_posture: device?.security_posture || 'unknown',
    }))
  }

  const handleResourceChange = (e) => {
    const resourceId = e.target.value
    const resource = resources.find(r => r.id === parseInt(resourceId))
    setSimState(prev => ({
      ...prev,
      resource_id: resourceId,
      resource_sensitivity: resource?.sensitivity || 'low',
    }))
  }

  const handleSimulate = async (e) => {
    e.preventDefault()
    try {
      setEvaluating(true)
      const payload = {
        user_id: parseInt(simState.user_id),
        resource_id: parseInt(simState.resource_id) || null,
        device_id: parseInt(simState.device_id) || null,
        location: simState.location,
        access_hour: parseInt(simState.access_hour),
        failed_login_attempts: parseInt(simState.failed_login_attempts),
        recent_denied_attempts: parseInt(simState.recent_denied_attempts),
        trust_status: simState.trust_status,
        security_posture: simState.security_posture,
        resource_sensitivity: simState.resource_sensitivity,
      }

      const res = await riskService.evaluate(payload)
      setResult(res.data)
    } catch (err) {
      alert(err.response?.data?.detail || 'Simulation evaluation failed')
    } finally {
      setEvaluating(false)
    }
  }

  if (loading) return <Loading message="Initializing Zero-Trust simulation sandbox..." />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <FlaskConical className="text-cyan-400" /> Risk Sandbox & Access Simulator
        </h1>
        <p className="text-slate-400 text-sm">
          Simulate security threat scenarios, context anomalies, and posture failures to test decision engine response
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Simulation Controls Panel */}
        <div className="lg:col-span-5 card p-6 space-y-5 border border-slate-800">
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2 border-b border-slate-800 pb-3">
            <Play className="w-4 h-4 text-cyan-400" /> Scenario Parameters
          </h2>

          <form onSubmit={handleSimulate} className="space-y-4 text-xs">
            {/* User Selection */}
            <div>
              <label className="block text-slate-300 font-semibold mb-1 uppercase">Select User Account</label>
              <select
                value={simState.user_id}
                onChange={(e) => setSimState({ ...simState, user_id: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:border-cyan-500"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username} ({u.role.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {/* Target Resource */}
            <div>
              <label className="block text-slate-300 font-semibold mb-1 uppercase">Target Protected Resource</label>
              <select
                value={simState.resource_id}
                onChange={handleResourceChange}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:border-cyan-500"
              >
                {resources.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.sensitivity.toUpperCase()} Sensitivity)
                  </option>
                ))}
              </select>
            </div>

            {/* Device */}
            <div>
              <label className="block text-slate-300 font-semibold mb-1 uppercase">Requesting Device</label>
              <select
                value={simState.device_id}
                onChange={handleDeviceChange}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:border-cyan-500"
              >
                <option value="">No Device</option>
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.device_name} ({d.trust_status.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {/* Manual Overrides */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1 uppercase">Trust Status Override</label>
                <select
                  value={simState.trust_status}
                  onChange={(e) => setSimState({ ...simState, trust_status: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:border-cyan-500"
                >
                  <option value="trusted">Trusted</option>
                  <option value="untrusted">Untrusted</option>
                  <option value="unknown">Unknown</option>
                  <option value="compromised">Compromised</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1 uppercase">Posture Override</label>
                <select
                  value={simState.security_posture}
                  onChange={(e) => setSimState({ ...simState, security_posture: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:border-cyan-500"
                >
                  <option value="healthy">Healthy</option>
                  <option value="warning">Warning</option>
                  <option value="compromised">Compromised</option>
                  <option value="unknown">Unknown</option>
                </select>
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-slate-300 font-semibold mb-1 uppercase">Access Location</label>
              <select
                value={simState.location}
                onChange={(e) => setSimState({ ...simState, location: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 focus:border-cyan-500"
              >
                <option value="Normal">Normal (Known Location)</option>
                <option value="New Location">New Location</option>
                <option value="Suspicious">Suspicious / High-Risk IP</option>
              </select>
            </div>

            {/* Time of Day */}
            <div>
              <div className="flex justify-between mb-1">
                <label className="text-slate-300 font-semibold uppercase">Access Time of Day</label>
                <span className="font-mono text-cyan-400 font-bold">{simState.access_hour}:00 Hours</span>
              </div>
              <input
                type="range"
                min="0"
                max="23"
                value={simState.access_hour}
                onChange={(e) => setSimState({ ...simState, access_hour: e.target.value })}
                className="w-full accent-cyan-500"
              />
            </div>

            {/* Anomaly Checkboxes */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <label className="block text-slate-400 font-bold uppercase text-[11px] tracking-wider mb-2">
                Simulated Anomaly Vectors
              </label>

              <div className="flex items-center justify-between">
                <span className="text-slate-300">Recent Failed Login Attempts:</span>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={simState.failed_login_attempts}
                  onChange={(e) => setSimState({ ...simState, failed_login_attempts: e.target.value })}
                  className="w-16 bg-slate-900 border border-slate-700 rounded text-center py-1 text-slate-100 font-mono"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300">Recent Denied Attempts:</span>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={simState.recent_denied_attempts}
                  onChange={(e) => setSimState({ ...simState, recent_denied_attempts: e.target.value })}
                  className="w-16 bg-slate-900 border border-slate-700 rounded text-center py-1 text-slate-100 font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={evaluating}
              className="w-full btn-primary py-3 font-semibold text-sm flex items-center justify-center gap-2 mt-4"
            >
              <FlaskConical className="w-4 h-4" />
              {evaluating ? 'Executing Risk Evaluation Engine...' : 'Run Simulation Evaluation'}
            </button>
          </form>
        </div>

        {/* Evaluation Output Panel */}
        <div className="lg:col-span-7 card p-6 space-y-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2 border-b border-slate-800 pb-3">
              <ShieldCheck className="w-4 h-4 text-cyan-400" /> Decision Engine Output
            </h2>

            {!result ? (
              <div className="h-96 flex flex-col items-center justify-center text-slate-500 space-y-3 text-center">
                <FlaskConical className="w-12 h-12 text-slate-700 animate-pulse" />
                <p className="text-sm font-medium">Select scenario parameters and run the simulation.</p>
              </div>
            ) : (
              <div className="space-y-6 mt-4">
                {/* Result Header */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-950 p-5 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-4">
                    <RiskGauge score={result.overall_score} size={80} />
                    <div>
                      <div className="text-xs text-slate-400 font-semibold uppercase">Engine Decision</div>
                      <div className="mt-1">
                        <DecisionBadge decision={result.decision} />
                      </div>
                      {result.hard_rule_applied && (
                        <div className="mt-1 text-[10px] text-rose-400 border border-rose-800/50 bg-rose-950/40 px-2 py-0.5 rounded uppercase font-bold inline-block">
                          Hard Rule Applied
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-400 font-semibold uppercase">Overall Risk Score</div>
                    <div className="text-3xl font-extrabold text-cyan-400 font-mono">
                      {result.overall_score.toFixed(1)} <span className="text-sm text-slate-500">/ 100</span>
                    </div>
                  </div>
                </div>

                {/* Factors Breakdown */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase text-slate-300 tracking-wider">
                    Risk Factor Breakdown (Add to score)
                  </h3>
                  <div className="space-y-2.5">
                    <RiskFactorBar label="Identity Risk" score={result.identity_risk} weight="Max 35" max={35} />
                    <RiskFactorBar label="Device Risk" score={result.device_risk} weight="Max 40" max={40} />
                    <RiskFactorBar label="Location Risk" score={result.location_risk} weight="Max 25" max={25} />
                    <RiskFactorBar label="Time Risk" score={result.time_risk} weight="Max 15" max={15} />
                    <RiskFactorBar label="Behavior Risk" score={result.behavior_risk} weight="Max 25" max={25} />
                    <RiskFactorBar label="Resource Multiplier Risk" score={result.resource_sensitivity_score} weight="Max 20" max={20} />
                  </div>
                </div>

                {/* Reason Details */}
                <div className="bg-slate-950/80 p-4 rounded-lg border border-slate-800 space-y-1">
                  <span className="text-xs font-semibold uppercase text-slate-400">Decision Reasons:</span>
                  <ul className="list-disc pl-5 text-sm text-slate-200 mt-2 space-y-1">
                    {result.decision_reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
                
                {/* Details mapping */}
                <div className="bg-slate-900 p-4 rounded-lg border border-slate-800 text-xs font-mono text-slate-400">
                  <div className="font-bold text-slate-300 mb-2 border-b border-slate-800 pb-1">Detailed Factor Assessment</div>
                  {Object.entries(result.factor_details).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span>{k}:</span> 
                      <span className="text-cyan-400">{v.toString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
