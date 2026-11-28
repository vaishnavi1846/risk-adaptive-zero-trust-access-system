/** Decision badge — maps backend decision strings to styled badges */
export function DecisionBadge({ decision }) {
  const map = {
    allow: { cls: 'badge-allow', label: '✓ ALLOW' },
    restrict: { cls: 'badge-restrict', label: '⚠ RESTRICT' },
    deny: { cls: 'badge-deny', label: '✕ DENY' },
  }
  const d = map[decision?.toLowerCase()] || { cls: 'badge-info', label: decision }
  return <span className={`badge ${d.cls}`}>{d.label}</span>
}

/** Trust status badge */
export function TrustBadge({ status }) {
  const map = {
    trusted: 'badge-trusted',
    untrusted: 'badge-untrusted',
    unknown: 'badge-unknown',
    compromised: 'badge-compromised',
  }
  return <span className={`badge ${map[status] || 'badge-info'}`}>{status}</span>
}

/** Severity badge */
export function SeverityBadge({ severity }) {
  const map = {
    info: 'badge-info',
    low: 'badge-allow',
    medium: 'badge-restrict',
    high: 'badge-deny',
    critical: 'badge-compromised',
  }
  return <span className={`badge ${map[severity] || 'badge-info'}`}>{severity}</span>
}

/** Risk level from score */
export function getRiskLevel(score) {
  if (score < 30) return { label: 'LOW', color: 'var(--risk-low)' }
  if (score < 60) return { label: 'MEDIUM', color: 'var(--risk-medium)' }
  return { label: 'HIGH', color: 'var(--risk-high)' }
}

/** Circular risk score gauge */
export function RiskGauge({ score }) {
  const { label, color } = getRiskLevel(score)
  return (
    <div className="risk-gauge">
      <div className="risk-score-circle" style={{ borderColor: color, color }}>
        <span className="risk-score-number">{Math.round(score)}</span>
        <span className="risk-score-label">{label}</span>
      </div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Risk Score / 100</div>
    </div>
  )
}

/** Factor score bar */
export function FactorBar({ label, score, maxScore = 100, weight }) {
  const { color } = getRiskLevel((score / maxScore) * 100)
  const pct = Math.min((score / maxScore) * 100, 100)
  return (
    <div className="risk-factor-bar">
      <div className="flex justify-between items-center text-xs mb-1">
        <span className="text-slate-300 font-medium">{label}</span>
        {weight && <span className="text-slate-500 font-mono">{weight}</span>}
      </div>
      <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden flex">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
      </div>
      <div className="flex justify-end text-[11px] font-mono text-cyan-400 font-bold mt-0.5">
        {typeof score === 'number' ? score.toFixed(1) : score} / {maxScore}
      </div>
    </div>
  )
}

export const RiskFactorBar = FactorBar


/** Loading state */
export function Loading({ message = 'Loading...' }) {
  return (
    <div className="loading-spinner">
      <div className="spinner" />
      <span>{message}</span>
    </div>
  )
}

/** Format datetime */
export function formatDate(dt) {
  if (!dt) return '—'
  return new Date(dt).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

/** Sensitivity badge */
export function SensitivityBadge({ level }) {
  const map = {
    low: 'badge-allow',
    medium: 'badge-info',
    high: 'badge-restrict',
    critical: 'badge-compromised',
  }
  return <span className={`badge ${map[level] || 'badge-info'}`}>{level}</span>
}
