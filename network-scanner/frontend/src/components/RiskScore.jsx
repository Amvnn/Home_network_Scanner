const BANDS = [
  { max: 25,  color: '#22c55e', label: 'Low' },
  { max: 50,  color: '#f59e0b', label: 'Moderate' },
  { max: 75,  color: '#f97316', label: 'High' },
  { max: 100, color: '#ef4444', label: 'Critical' },
]

function getBand(score) {
  return BANDS.find(b => score <= b.max) ?? BANDS[BANDS.length - 1]
}

export default function RiskScore({ score = 0 }) {
  const clamped = Math.min(100, Math.max(0, score))
  const band = getBand(clamped)

  const radius = 54
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference * (1 - clamped / 100)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
      <svg
        width="140"
        height="140"
        viewBox="0 0 140 140"
        role="img"
        aria-label={`Risk score: ${clamped} — ${band.label}`}
      >
        {/* Background track */}
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="14"
        />
        {/* Score arc */}
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke={band.color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 70 70)"
          style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.4s ease' }}
        />
        {/* Numeric score */}
        <text
          x="70"
          y="65"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="26"
          fontWeight="700"
          fill="#111827"
        >
          {clamped}
        </text>
        {/* Band label */}
        <text
          x="70"
          y="88"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="12"
          fontWeight="500"
          fill={band.color}
        >
          {band.label}
        </text>
      </svg>
      <p style={{ margin: 0, fontSize: '0.85rem', color: '#6b7280' }}>Risk Score</p>
    </div>
  )
}
