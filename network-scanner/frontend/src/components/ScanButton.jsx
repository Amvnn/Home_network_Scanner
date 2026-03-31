import { useState } from 'react'
import { useScan } from '../hooks/useScan'

const DEPTH_OPTIONS = [
  { value: 'quick',    label: 'Quick',    desc: 'Common ports only' },
  { value: 'standard', label: 'Standard', desc: 'Balanced scan' },
  { value: 'deep',     label: 'Deep',     desc: 'Full port range' },
]

export default function ScanButton() {
  const [targetIP, setTargetIP] = useState('')
  const [depth, setDepth] = useState('standard')
  const [ipError, setIpError] = useState('')

  const { scanState, progress, currentPhase, findings, riskScore, error, startScan, reset } = useScan()

  const isIdle     = scanState === 'idle'
  const isScanning = scanState === 'scanning'
  const isComplete = scanState === 'complete'
  const isError    = scanState === 'error'

  function validateIP(value) {
    const ipv4 = /^(\d{1,3}\.){3}\d{1,3}$/
    if (!value) return 'IP address is required'
    if (!ipv4.test(value)) return 'Enter a valid IPv4 address (e.g. 192.168.1.1)'
    const parts = value.split('.').map(Number)
    if (parts.some(p => p > 255)) return 'Each octet must be 0–255'
    return ''
  }

  function handleStart() {
    const err = validateIP(targetIP)
    if (err) { setIpError(err); return }
    setIpError('')
    startScan(targetIP, depth)
  }

  function handleReset() {
    reset()
    setTargetIP('')
    setDepth('standard')
    setIpError('')
  }

  return (
    <div style={{
      background: '#fff',
      border: '1px solid #e5e7eb',
      borderRadius: '0.75rem',
      padding: '1.5rem',
      maxWidth: '520px',
      margin: '0 auto',
    }}>
      <h2 style={{ margin: '0 0 1.25rem', fontSize: '1.1rem', fontWeight: 700, color: '#111827' }}>
        Start a Scan
      </h2>

      {/* IP input */}
      <div style={{ marginBottom: '1rem' }}>
        <label
          htmlFor="target-ip"
          style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '0.35rem' }}
        >
          Router / Gateway IP
        </label>
        <input
          id="target-ip"
          type="text"
          value={targetIP}
          onChange={e => { setTargetIP(e.target.value); setIpError('') }}
          placeholder="192.168.1.1"
          disabled={isScanning}
          aria-describedby={ipError ? 'ip-error' : undefined}
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: '0.5rem 0.75rem',
            fontSize: '0.95rem',
            border: `1px solid ${ipError ? '#ef4444' : '#d1d5db'}`,
            borderRadius: '0.375rem',
            outline: 'none',
            background: isScanning ? '#f9fafb' : '#fff',
            color: '#111827',
          }}
        />
        {ipError && (
          <p id="ip-error" role="alert" style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', color: '#ef4444' }}>
            {ipError}
          </p>
        )}
      </div>

      {/* Depth selector */}
      <div style={{ marginBottom: '1.25rem' }}>
        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '0.35rem' }}>
          Scan Depth
        </label>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {DEPTH_OPTIONS.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDepth(opt.value)}
              disabled={isScanning}
              title={opt.desc}
              aria-pressed={depth === opt.value}
              style={{
                flex: 1,
                padding: '0.45rem 0',
                fontSize: '0.85rem',
                fontWeight: depth === opt.value ? 700 : 400,
                border: `1px solid ${depth === opt.value ? '#3b82f6' : '#d1d5db'}`,
                borderRadius: '0.375rem',
                background: depth === opt.value ? '#eff6ff' : '#fff',
                color: depth === opt.value ? '#1d4ed8' : '#374151',
                cursor: isScanning ? 'not-allowed' : 'pointer',
                opacity: isScanning ? 0.6 : 1,
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p style={{ margin: '0.3rem 0 0', fontSize: '0.75rem', color: '#6b7280' }}>
          {DEPTH_OPTIONS.find(o => o.value === depth)?.desc}
        </p>
      </div>

      {/* Scanning progress */}
      {isScanning && (
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#6b7280', marginBottom: '0.3rem' }}>
            <span>{currentPhase || 'Initialising…'}</span>
            <span>{progress}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Scan progress"
            style={{ width: '100%', height: '8px', background: '#e5e7eb', borderRadius: '9999px', overflow: 'hidden' }}
          >
            <div style={{
              height: '100%',
              width: `${progress}%`,
              background: '#3b82f6',
              borderRadius: '9999px',
              transition: 'width 0.4s ease',
            }} />
          </div>
          {findings.length > 0 && (
            <p style={{ margin: '0.4rem 0 0', fontSize: '0.75rem', color: '#6b7280' }}>
              {findings.length} finding{findings.length !== 1 ? 's' : ''} so far
            </p>
          )}
        </div>
      )}

      {/* Complete summary */}
      {isComplete && (
        <div style={{
          marginBottom: '1rem',
          padding: '0.75rem 1rem',
          background: '#f0fdf4',
          border: '1px solid #86efac',
          borderRadius: '0.5rem',
          fontSize: '0.85rem',
          color: '#166534',
        }}>
          Scan complete — risk score: <strong>{riskScore}</strong>, {findings.length} finding{findings.length !== 1 ? 's' : ''} found.
        </div>
      )}

      {/* Error message */}
      {isError && error && (
        <div
          role="alert"
          style={{
            marginBottom: '1rem',
            padding: '0.75rem 1rem',
            background: '#fef2f2',
            border: '1px solid #fca5a5',
            borderRadius: '0.5rem',
            fontSize: '0.85rem',
            color: '#991b1b',
          }}
        >
          {error}
        </div>
      )}

      {/* Action buttons */}
      {(isIdle || isError || isComplete) && (
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {isIdle && (
            <button
              type="button"
              onClick={handleStart}
              style={{
                flex: 1,
                padding: '0.6rem 1rem',
                fontSize: '0.95rem',
                fontWeight: 700,
                background: '#3b82f6',
                color: '#fff',
                border: 'none',
                borderRadius: '0.5rem',
                cursor: 'pointer',
              }}
            >
              Start Scan
            </button>
          )}
          {(isComplete || isError) && (
            <button
              type="button"
              onClick={handleReset}
              style={{
                flex: 1,
                padding: '0.6rem 1rem',
                fontSize: '0.95rem',
                fontWeight: 700,
                background: isError ? '#ef4444' : '#3b82f6',
                color: '#fff',
                border: 'none',
                borderRadius: '0.5rem',
                cursor: 'pointer',
              }}
            >
              Scan Again
            </button>
          )}
        </div>
      )}

      {/* Scanning spinner/label */}
      {isScanning && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.6rem 1rem',
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '0.5rem',
          fontSize: '0.9rem',
          color: '#1d4ed8',
          fontWeight: 600,
        }}>
          <span aria-hidden="true" style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span>
          Scanning…
        </div>
      )}
    </div>
  )
}
