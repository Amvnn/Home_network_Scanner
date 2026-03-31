import React, { useState } from 'react'
import FindingCard from './FindingCard'

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low']

const SEVERITY_STYLES = {
  critical: { badge: '#ef4444', bg: '#fef2f2', border: '#fca5a5' },
  high:     { badge: '#f97316', bg: '#fff7ed', border: '#fdba74' },
  medium:   { badge: '#f59e0b', bg: '#fffbeb', border: '#fcd34d' },
  low:      { badge: '#22c55e', bg: '#f0fdf4', border: '#86efac' },
}

function SeverityGroup({ severity, findings }) {
  const [open, setOpen] = useState(true)
  const styles = SEVERITY_STYLES[severity]

  return (
    <div style={{ marginBottom: '1rem' }}>
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          padding: '0.6rem 0.75rem',
          background: styles.bg,
          border: `1px solid ${styles.border}`,
          borderRadius: open ? '0.5rem 0.5rem 0 0' : '0.5rem',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <span style={{
          background: styles.badge,
          color: '#fff',
          fontSize: '0.7rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          padding: '0.15rem 0.5rem',
          borderRadius: '9999px',
        }}>
          {severity}
        </span>

        <span style={{ flex: 1, fontWeight: 600, color: '#111827', fontSize: '0.9rem' }}>
          {severity.charAt(0).toUpperCase() + severity.slice(1)} Findings
        </span>

        <span style={{
          background: styles.badge,
          color: '#fff',
          fontSize: '0.75rem',
          fontWeight: 700,
          padding: '0.1rem 0.55rem',
          borderRadius: '9999px',
          minWidth: '1.5rem',
          textAlign: 'center',
        }}>
          {findings.length}
        </span>

        <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div style={{
          border: `1px solid ${styles.border}`,
          borderTop: 'none',
          borderRadius: '0 0 0.5rem 0.5rem',
          padding: '0.75rem',
          background: '#fff',
        }}>
          {findings.map(f => <FindingCard key={f.id} finding={f} />)}
        </div>
      )}
    </div>
  )
}

export default function FindingsList({ findings = [] }) {
  if (findings.length === 0) {
    return (
      <p style={{ color: '#6b7280', textAlign: 'center', padding: '1rem' }}>
        No findings to display.
      </p>
    )
  }

  const grouped = SEVERITY_ORDER.reduce((acc, sev) => {
    const group = findings.filter(f => f.severity === sev)
    if (group.length > 0) acc[sev] = group
    return acc
  }, {})

  return (
    <div>
      {Object.entries(grouped).map(([sev, items]) => (
        <SeverityGroup key={sev} severity={sev} findings={items} />
      ))}
    </div>
  )
}
