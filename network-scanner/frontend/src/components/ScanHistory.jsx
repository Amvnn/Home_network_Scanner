import { useState, useEffect } from 'react'
import { getScanHistory } from '../services/api'

const RISK_COLOR = (score) => {
  if (score <= 25) return '#22c55e'
  if (score <= 50) return '#f59e0b'
  if (score <= 75) return '#f97316'
  return '#ef4444'
}

const STATUS_BADGE = {
  completed: { bg: '#dcfce7', color: '#16a34a' },
  failed:    { bg: '#fee2e2', color: '#dc2626' },
  running:   { bg: '#dbeafe', color: '#2563eb' },
  pending:   { bg: '#f3f4f6', color: '#6b7280' },
}

export default function ScanHistory({ onViewResults }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    getScanHistory()
      .then(setHistory)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
        Loading history…
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem', color: '#ef4444' }}>
        Failed to load history: {error}
      </div>
    )
  }

  if (history.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
        No previous scans found.
      </div>
    )
  }

  return (
    <div>
      <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>
        Scan History
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {history.map((scan) => {
          const badge = STATUS_BADGE[scan.status] ?? STATUS_BADGE.pending
          return (
            <div
              key={scan.scanId}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '0.875rem 1rem',
                background: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
              }}
            >
              {/* Target IP */}
              <span style={{ fontWeight: 600, color: '#111827', minWidth: '9rem', fontFamily: 'monospace' }}>
                {scan.targetIP}
              </span>

              {/* Date */}
              <span style={{ color: '#6b7280', fontSize: '0.85rem', flex: 1 }}>
                {new Date(scan.startedAt).toLocaleString()}
              </span>

              {/* Depth */}
              <span style={{ color: '#9ca3af', fontSize: '0.8rem', textTransform: 'capitalize' }}>
                {scan.scanDepth}
              </span>

              {/* Status badge */}
              <span style={{
                background: badge.bg,
                color: badge.color,
                fontSize: '0.75rem',
                fontWeight: 600,
                padding: '0.2rem 0.6rem',
                borderRadius: '9999px',
                textTransform: 'capitalize',
              }}>
                {scan.status}
              </span>

              {/* Risk score */}
              {scan.status === 'completed' && (
                <span style={{
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  color: RISK_COLOR(scan.riskScore),
                  minWidth: '3rem',
                  textAlign: 'right',
                }}>
                  {scan.riskScore}
                </span>
              )}

              {/* View Results button */}
              {scan.status === 'completed' && (
                <button
                  onClick={() => onViewResults?.(scan)}
                  style={{
                    padding: '0.35rem 0.85rem',
                    background: '#2563eb',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '0.375rem',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  View Results
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
