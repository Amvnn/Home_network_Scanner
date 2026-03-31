import React, { useState } from 'react'
import FixInstructions from './FixInstructions'

const SEVERITY_STYLES = {
  critical: { bg: '#fef2f2', border: '#fca5a5', badge: '#ef4444', text: '#fff' },
  high:     { bg: '#fff7ed', border: '#fdba74', badge: '#f97316', text: '#fff' },
  medium:   { bg: '#fffbeb', border: '#fcd34d', badge: '#f59e0b', text: '#fff' },
  low:      { bg: '#f0fdf4', border: '#86efac', badge: '#22c55e', text: '#fff' },
}

const CATEGORY_ICONS = {
  port:          '🔌',
  credential:    '🔑',
  firmware:      '💾',
  configuration: '⚙️',
  wifi:          '📶',
}

export default function FindingCard({ finding }) {
  const [expanded, setExpanded] = useState(false)

  const styles = SEVERITY_STYLES[finding.severity] ?? SEVERITY_STYLES.low
  const icon = CATEGORY_ICONS[finding.category] ?? '⚠️'

  return (
    <div style={{
      background: styles.bg,
      border: `1px solid ${styles.border}`,
      borderRadius: '0.5rem',
      marginBottom: '0.75rem',
      overflow: 'hidden',
    }}>
      {/* Header row */}
      <button
        onClick={() => setExpanded(e => !e)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '0.75rem 1rem',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left',
        }}
        aria-expanded={expanded}
      >
        <span style={{ fontSize: '1.25rem' }}>{icon}</span>

        <span style={{
          background: styles.badge,
          color: styles.text,
          fontSize: '0.7rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          padding: '0.15rem 0.5rem',
          borderRadius: '9999px',
          flexShrink: 0,
        }}>
          {finding.severity}
        </span>

        <span style={{ flex: 1, fontWeight: 600, fontSize: '0.95rem', color: '#111827' }}>
          {finding.title}
        </span>

        <span style={{ color: '#6b7280', fontSize: '0.85rem', flexShrink: 0 }}>
          {finding.affectedTarget}
        </span>

        <span style={{ color: '#6b7280', fontSize: '0.8rem', flexShrink: 0 }}>
          {expanded ? '▲' : '▼'}
        </span>
      </button>

      {/* Expanded body */}
      {expanded && (
        <div style={{ padding: '0 1rem 1rem 1rem', borderTop: `1px solid ${styles.border}` }}>
          <p style={{ margin: '0.75rem 0 0.5rem', color: '#374151', fontSize: '0.9rem' }}>
            {finding.description}
          </p>
          <p style={{ margin: '0 0 0.5rem', color: '#6b7280', fontSize: '0.8rem' }}>
            Category: <strong>{finding.category}</strong>
            {finding.technicalDetails?.simulated && (
              <span style={{ marginLeft: '0.5rem', color: '#9ca3af', fontStyle: 'italic' }}>(simulated)</span>
            )}
          </p>
          <div style={{ marginTop: '0.75rem' }}>
            <strong style={{ fontSize: '0.85rem', color: '#374151' }}>How to fix:</strong>
            <FixInstructions instructions={finding.fixInstructions} />
          </div>
        </div>
      )}
    </div>
  )
}
