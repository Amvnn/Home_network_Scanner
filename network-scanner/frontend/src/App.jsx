import { useScan } from './hooks/useScan'
import ScanProgress from './components/ScanProgress'
import RiskScore from './components/RiskScore'
import FindingsList from './components/FindingsList'
import EmailReport from './components/EmailReport'
import ScanHistory from './components/ScanHistory'

const DEPTH_OPTIONS = [
  { value: 'quick',    label: 'Quick',    desc: 'Common ports only' },
  { value: 'standard', label: 'Standard', desc: 'Balanced scan' },
  { value: 'deep',     label: 'Deep',     desc: 'Full port range' },
]

import { useState, useEffect } from 'react'

function ScanForm({ onStart, disabled }) {
  const [targetIP, setTargetIP] = useState('')
  const [depth, setDepth] = useState('standard')
  const [ipError, setIpError] = useState('')

  function validate(value) {
    if (!value) return 'IP address is required'
    const ipv4 = /^(\d{1,3}\.){3}\d{1,3}$/
    if (!ipv4.test(value)) return 'Enter a valid IPv4 address (e.g. 192.168.1.1)'
    if (value.split('.').map(Number).some(p => p > 255)) return 'Each octet must be 0–255'
    return ''
  }

  function handleSubmit() {
    const err = validate(targetIP)
    if (err) { setIpError(err); return }
    setIpError('')
    onStart(targetIP, depth)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div>
        <label htmlFor="target-ip" style={labelStyle}>Router / Gateway IP</label>
        <input
          id="target-ip"
          type="text"
          value={targetIP}
          onChange={e => { setTargetIP(e.target.value); setIpError('') }}
          placeholder="192.168.1.1"
          disabled={disabled}
          aria-describedby={ipError ? 'ip-error' : undefined}
          style={{ ...inputStyle, borderColor: ipError ? '#ef4444' : '#d1d5db' }}
        />
        {ipError && <p id="ip-error" role="alert" style={errorTextStyle}>{ipError}</p>}
      </div>

      <div>
        <label style={labelStyle}>Scan Depth</label>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {DEPTH_OPTIONS.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDepth(opt.value)}
              disabled={disabled}
              aria-pressed={depth === opt.value}
              title={opt.desc}
              style={{
                flex: 1,
                padding: '0.45rem 0',
                fontSize: '0.85rem',
                fontWeight: depth === opt.value ? 700 : 400,
                border: `1px solid ${depth === opt.value ? '#3b82f6' : '#d1d5db'}`,
                borderRadius: '0.375rem',
                background: depth === opt.value ? '#eff6ff' : '#fff',
                color: depth === opt.value ? '#1d4ed8' : '#374151',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.6 : 1,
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

      <button
        type="button"
        onClick={handleSubmit}
        disabled={disabled}
        style={{
          padding: '0.65rem 1rem',
          fontSize: '0.95rem',
          fontWeight: 700,
          background: disabled ? '#93c5fd' : '#3b82f6',
          color: '#fff',
          border: 'none',
          borderRadius: '0.5rem',
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
      >
        {disabled ? 'Scanning…' : 'Start Scan'}
      </button>
    </div>
  )
}

export default function App() {
  const {
    scanState,
    scanId,
    progress,
    currentPhase,
    findings,
    riskScore,
    summary,
    error,
    startScan,
    reset,
    loadHistoricalScan,
  } = useScan()

  const [historyRefreshKey, setHistoryRefreshKey] = useState(0)

  const isIdle     = scanState === 'idle'
  const isScanning = scanState === 'scanning'
  const isComplete = scanState === 'complete'
  const isError    = scanState === 'error'

  // Refresh history whenever a scan completes
  useEffect(() => {
    if (scanState === 'complete') {
      setHistoryRefreshKey((k) => k + 1)
    }
  }, [scanState])

  function handleViewResults(scan) {
    loadHistoricalScan(scan.scanId)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb', fontFamily: 'system-ui, sans-serif' }}>
      <header style={{
        background: '#1e3a5f',
        color: '#fff',
        padding: '1.25rem 2rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
      }}>
        <span style={{ fontSize: '1.5rem' }}>🔒</span>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>Home Network Security Scanner</h1>
          <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.75 }}>
            Scan your router for open ports, default credentials, and misconfigurations
          </p>
        </div>
      </header>

      <main style={{ maxWidth: '860px', margin: '0 auto', padding: '2rem 1rem' }}>

        {/* Scan card */}
        <section style={cardStyle}>
          {(isIdle || isError) && (
            <>
              <h2 style={sectionHeadingStyle}>Start a Scan</h2>
              {isError && error && (
                <div role="alert" style={{ ...alertStyle, background: '#fef2f2', borderColor: '#fca5a5', color: '#991b1b', marginBottom: '1rem' }}>
                  {error}
                </div>
              )}
              <ScanForm onStart={startScan} disabled={false} />
              {isError && (
                <button onClick={reset} style={{ marginTop: '0.75rem', ...linkButtonStyle }}>
                  Clear and try again
                </button>
              )}
            </>
          )}

          {isScanning && (
            <>
              <h2 style={sectionHeadingStyle}>Scanning…</h2>
              <ScanProgress progress={progress} currentPhase={currentPhase} findings={findings} />
            </>
          )}

          {isComplete && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ ...sectionHeadingStyle, marginBottom: '0.25rem' }}>Scan Complete</h2>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#6b7280' }}>
                    {findings.length} finding{findings.length !== 1 ? 's' : ''} —
                    critical: {summary.critical}, high: {summary.high}, medium: {summary.medium}, low: {summary.low}
                  </p>
                </div>
                <RiskScore score={riskScore} />
              </div>

              <FindingsList findings={findings} />

              {scanId && <EmailReport scanId={scanId} />}

              <button onClick={reset} style={linkButtonStyle}>
                ← Start a new scan
              </button>
            </div>
          )}
        </section>

        {/* Scan history — always visible */}
        <section style={{ ...cardStyle, marginTop: '1.5rem' }}>
          <ScanHistory onViewResults={handleViewResults} refreshKey={historyRefreshKey} />
        </section>

      </main>
    </div>
  )
}

// Shared styles
const cardStyle = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '0.75rem',
  padding: '1.5rem',
}

const sectionHeadingStyle = {
  margin: '0 0 1.25rem',
  fontSize: '1.1rem',
  fontWeight: 700,
  color: '#111827',
}

const labelStyle = {
  display: 'block',
  fontSize: '0.85rem',
  fontWeight: 600,
  color: '#374151',
  marginBottom: '0.35rem',
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.5rem 0.75rem',
  fontSize: '0.95rem',
  border: '1px solid #d1d5db',
  borderRadius: '0.375rem',
  outline: 'none',
  color: '#111827',
}

const errorTextStyle = {
  margin: '0.3rem 0 0',
  fontSize: '0.8rem',
  color: '#ef4444',
}

const alertStyle = {
  padding: '0.75rem 1rem',
  border: '1px solid',
  borderRadius: '0.5rem',
  fontSize: '0.875rem',
}

const linkButtonStyle = {
  background: 'none',
  border: 'none',
  color: '#2563eb',
  fontSize: '0.875rem',
  cursor: 'pointer',
  padding: 0,
  textDecoration: 'underline',
  alignSelf: 'flex-start',
}
