import FindingCard from './FindingCard'

const PHASE_LABELS = {
  init:       'Initialising scan',
  port_scan:  'Scanning ports',
  cred_check: 'Checking default credentials',
  firmware:   'Analysing firmware',
  router_cfg: 'Analysing router config',
  scoring:    'Calculating risk score',
  complete:   'Scan complete',
}

export default function ScanProgress({ progress = 0, currentPhase = '', findings = [] }) {
  const phaseLabel = PHASE_LABELS[currentPhase] ?? currentPhase
  const clamped = Math.min(100, Math.max(0, progress))
  const isComplete = currentPhase === 'complete'

  return (
    <div style={{ padding: '1rem 0' }}>
      {/* Phase label */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '0.5rem',
      }}>
        <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#374151' }}>
          {phaseLabel}
        </span>
        <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>
          {clamped}%
        </span>
      </div>

      {/* Progress bar */}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Scan progress"
        style={{
          width: '100%',
          height: '10px',
          background: '#e5e7eb',
          borderRadius: '9999px',
          overflow: 'hidden',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{
          height: '100%',
          width: `${clamped}%`,
          background: isComplete ? '#22c55e' : '#3b82f6',
          borderRadius: '9999px',
          transition: 'width 0.4s ease, background 0.3s ease',
        }} />
      </div>

      {/* Live findings feed */}
      {findings.length > 0 && (
        <div>
          <h3 style={{
            margin: '0 0 0.75rem',
            fontSize: '0.9rem',
            fontWeight: 600,
            color: '#374151',
          }}>
            Live Findings
            <span style={{
              marginLeft: '0.5rem',
              background: '#3b82f6',
              color: '#fff',
              fontSize: '0.7rem',
              fontWeight: 700,
              padding: '0.1rem 0.5rem',
              borderRadius: '9999px',
            }}>
              {findings.length}
            </span>
          </h3>
          <div>
            {findings.map(finding => (
              <FindingCard key={finding.id} finding={finding} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
