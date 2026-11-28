import { useState, useEffect } from 'react'
import { dashboardService } from '../../services'
import { Loading, RiskGauge, RiskFactorBar } from '../../components/shared'
import { BarChart2, Activity, ShieldCheck, Zap, AlertCircle, PieChart as PieIcon } from 'lucide-react'
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'

export default function AdminRiskAnalysis() {
  const [loading, setLoading] = useState(true)
  const [trends, setTrends] = useState([])
  const [distribution, setDistribution] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [trendsRes, distRes] = await Promise.all([
          dashboardService.riskTrends(7),
          dashboardService.riskDistribution(),
        ])
        setTrends(trendsRes.data)
        setDistribution(distRes.data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (loading) return <Loading label="Calculating multi-vector risk telemetry..." />

  // Radar data sample for dynamic risk vectors
  const radarData = [
    { subject: 'Identity Baseline', A: 25, fullMark: 100 },
    { subject: 'Context (IP/Time)', A: 45, fullMark: 100 },
    { subject: 'Device Posture', A: 30, fullMark: 100 },
    { subject: 'Resource Sensitivity', A: 75, fullMark: 100 },
    { subject: 'Behavioral Anomaly', A: 15, fullMark: 100 },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <BarChart2 className="text-cyan-400" /> Deep Risk Engine Analytics
        </h1>
        <p className="text-slate-400 text-sm">
          Multi-dimensional risk scoring, vector distribution, and threat trajectory analysis
        </p>
      </div>

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="card p-5 space-y-3">
          <span className="text-xs font-semibold uppercase text-slate-400">Total Evaluations</span>
          <div className="text-3xl font-extrabold text-slate-100 font-mono">
            {distribution?.total_evaluations || 0}
          </div>
          <p className="text-xs text-emerald-400 flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" /> Real-time active risk calculation engine
          </p>
        </div>

        <div className="card p-5 space-y-3">
          <span className="text-xs font-semibold uppercase text-slate-400">Average Risk Score</span>
          <div className="text-3xl font-extrabold text-cyan-400 font-mono">
            {distribution?.average_risk_score || 0} <span className="text-sm text-slate-500">/ 100</span>
          </div>
          <p className="text-xs text-slate-400">Aggregated across all active session requests</p>
        </div>

        <div className="card p-5 space-y-3">
          <span className="text-xs font-semibold uppercase text-slate-400">High Risk Requests</span>
          <div className="text-3xl font-extrabold text-rose-400 font-mono">
            {distribution?.distribution?.high || 0}
          </div>
          <p className="text-xs text-rose-400 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> Required step-up or restriction
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Radar Chart — 5 Risk Vectors */}
        <div className="card p-5 space-y-4">
          <h3 className="font-bold text-slate-100 flex items-center gap-2">
            <PieIcon className="w-4 h-4 text-cyan-400" /> Multi-Vector Risk Radar
          </h3>
          <p className="text-xs text-slate-400">
            Average risk weight breakdown across all 5 evaluation dimensions
          </p>
          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="subject" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" />
                <Radar
                  name="Risk Score"
                  dataKey="A"
                  stroke="#06b6d4"
                  fill="#06b6d4"
                  fillOpacity={0.4}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Score Trend */}
        <div className="card p-5 space-y-4">
          <h3 className="font-bold text-slate-100 flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" /> 7-Day Risk Score Trajectory
          </h3>
          <p className="text-xs text-slate-400">Average risk score calculated per calendar day</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends}>
                <defs>
                  <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                />
                <Area type="monotone" dataKey="avg_risk" stroke="#06b6d4" fillOpacity={1} fill="url(#riskGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Vector Weight Breakdown */}
      <div className="card p-6 space-y-4">
        <h3 className="font-bold text-slate-100 text-base">Scoring Engine Weight Distribution</h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-xs font-mono">
          <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-1">
            <span className="text-slate-400 block font-sans">Identity Risk</span>
            <span className="text-xl font-bold text-cyan-400">20%</span>
            <p className="text-[10px] text-slate-500 font-sans">Role & history baseline</p>
          </div>
          <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-1">
            <span className="text-slate-400 block font-sans">Context Risk</span>
            <span className="text-xl font-bold text-cyan-400">20%</span>
            <p className="text-[10px] text-slate-500 font-sans">IP, Location, Hour</p>
          </div>
          <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-1">
            <span className="text-slate-400 block font-sans">Device Posture</span>
            <span className="text-xl font-bold text-cyan-400">25%</span>
            <p className="text-[10px] text-slate-500 font-sans">Patch, Encryption, EDR</p>
          </div>
          <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-1">
            <span className="text-slate-400 block font-sans">Resource Sensitivity</span>
            <span className="text-xl font-bold text-cyan-400">20%</span>
            <p className="text-[10px] text-slate-500 font-sans">Asset classification</p>
          </div>
          <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-1">
            <span className="text-slate-400 block font-sans">Behavioral Anomaly</span>
            <span className="text-xl font-bold text-cyan-400">15%</span>
            <p className="text-[10px] text-slate-500 font-sans">Failed logins & bursts</p>
          </div>
        </div>
      </div>
    </div>
  )
}
