import { useState, useEffect, useCallback } from 'react'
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

export default function ScanHistory({ onViewResults, refreshKey }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    getScanHistory()
      .then((data) => setHistory(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#111827' }}>
          Scan History
        </h2>
        <button
          onClick={load}
          disabled={loading}
          style={{
            background: 'none',
            border: '1px solid #d1d5db',
            borderRadius: '0.375rem',
            padding: '0.25rem 0.6rem',
            fontSize: '0.8rem',
            color: '#374151',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Loading…' : '↻ Refresh'}
        </button>
      </div>

      {error && (
        <div style={{ padding: '0.75rem', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '0.5rem', color: '#991b1b', fontSize: '0.875rem', marginBottom: '1rem' }}>
          Failed to load history: {error}
        </div>
      )}

      {!loading && !error && history.length === 0 && (
        <p style={{ textAlign: 'center', padding: '1.5rem 0', color: '#6b7280', margin: 0 }}>
          No previous scans. Run your first scan above.
        </p>
      )}

      {history.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {history.map((scan) => {
            const badge = STATUS_BADGE[scan.status] ?? STATUS_BADGE.pending
            const s = scan.summary ?? {}
            return (
              <div
                key={scan.scanId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  background: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.5rem',
                }}
              >
                {/* Target IP */}
                <span style={{ fontWeight: 700, color: '#111827', fontFamily: 'monospace', fontSize: '0.95rem', minWidth: '8rem' }}>
                  {scan.targetIP}
                </span>

                {/* Date */}
                <span style={{ color: '#4b5563', fontSize: '0.82rem', flex: 1, minWidth: '10rem' }}>
                  {new Date(scan.startedAt).toLocaleString()}
                </span>

                {/* Depth */}
                {scan.scanDepth && (
                  <span style={{ color: '#6b7280', fontSize: '0.78rem', textTransform: 'capitalize', background: '#f3f4f6', padding: '0.15rem 0.5rem', borderRadius: '0.25rem' }}>
                    {scan.scanDepth}
                  </span>
                )}

                {/* Status badge */}
                <span style={{
                  background: badge.bg,
                  color: badge.color,
                  fontSize: '0.75rem',
                  fontWeight: 700,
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
                    fontSize: '0.95rem',
                    color: RISK_COLOR(scan.riskScore),
                    minWidth: '2.5rem',
                    textAlign: 'right',
                  }}>
                    {scan.riskScore}
                  </span>
                )}

                {/* Severity counts */}
                {scan.status === 'completed' && (
                  <span style={{ fontSize: '0.78rem', color: '#6b7280', whiteSpace: 'nowrap' }}>
                    {s.critical > 0 && <span style={{ color: '#ef4444', fontWeight: 700 }}>{s.critical}C </span>}
                    {s.high > 0 && <span style={{ color: '#f97316', fontWeight: 700 }}>{s.high}H </span>}
                    {s.medium > 0 && <span style={{ color: '#f59e0b' }}>{s.medium}M </span>}
                    {s.low > 0 && <span style={{ color: '#22c55e' }}>{s.low}L</span>}
                    {!s.critical && !s.high && !s.medium && !s.low && <span>0 findings</span>}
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
      )}
    </div>
  )
}
