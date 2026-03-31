import { useState } from 'react'
import { generateReport, emailReport } from '../services/api'

export default function EmailReport({ scanId }) {
  const [email, setEmail] = useState('')
  const [emailStatus, setEmailStatus] = useState(null) // null | 'loading' | 'success' | 'error'
  const [emailError, setEmailError] = useState(null)
  const [pdfStatus, setPdfStatus] = useState(null) // null | 'loading' | 'error'
  const [pdfError, setPdfError] = useState(null)
  const [htmlStatus, setHtmlStatus] = useState(null) // null | 'loading' | 'error'
  const [htmlError, setHtmlError] = useState(null)

  const isValidEmail = (val) => val.trim().length > 0 && val.includes('@')

  const handleSendEmail = async () => {
    if (!isValidEmail(email)) {
      setEmailError('Please enter a valid email address.')
      return
    }
    setEmailStatus('loading')
    setEmailError(null)
    try {
      await emailReport(scanId, email.trim())
      setEmailStatus('success')
    } catch (err) {
      setEmailStatus('error')
      setEmailError(err.message ?? 'Failed to send email.')
    }
  }

  const handleDownloadPdf = async () => {
    setPdfStatus('loading')
    setPdfError(null)
    try {
      const blob = await generateReport(scanId, 'pdf')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `scan-report-${scanId}.pdf`
      a.click()
      URL.revokeObjectURL(url)
      setPdfStatus(null)
    } catch (err) {
      setPdfStatus('error')
      setPdfError(err.message ?? 'Failed to download PDF.')
    }
  }

  const handleDownloadHtml = async () => {
    setHtmlStatus('loading')
    setHtmlError(null)
    try {
      const html = await generateReport(scanId, 'html')
      const blob = new Blob([html], { type: 'text/html' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `scan-report-${scanId}.html`
      a.click()
      URL.revokeObjectURL(url)
      setHtmlStatus(null)
    } catch (err) {
      setHtmlStatus('error')
      setHtmlError(err.message ?? 'Failed to download HTML.')
    }
  }

  return (
    <div style={{
      background: '#fff',
      border: '1px solid #e5e7eb',
      borderRadius: '0.5rem',
      padding: '1.25rem 1.5rem',
    }}>
      <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#111827', marginBottom: '1.25rem' }}>
        Export Report
      </h2>

      {/* Email section */}
      <div style={{ marginBottom: '1.25rem' }}>
        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.5rem' }}>
          Email Report
        </label>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (emailError) setEmailError(null)
              if (emailStatus === 'success') setEmailStatus(null)
            }}
            placeholder="you@example.com"
            style={{
              flex: '1',
              minWidth: '12rem',
              padding: '0.5rem 0.75rem',
              border: `1px solid ${emailError ? '#ef4444' : '#d1d5db'}`,
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              color: '#111827',
              outline: 'none',
            }}
          />
          <button
            onClick={handleSendEmail}
            disabled={emailStatus === 'loading'}
            style={{
              padding: '0.5rem 1rem',
              background: emailStatus === 'loading' ? '#93c5fd' : '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: emailStatus === 'loading' ? 'not-allowed' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {emailStatus === 'loading' ? 'Sending…' : 'Send Email'}
          </button>
        </div>

        {emailError && (
          <p style={{ marginTop: '0.4rem', fontSize: '0.8rem', color: '#ef4444' }}>{emailError}</p>
        )}
        {emailStatus === 'success' && (
          <p style={{ marginTop: '0.4rem', fontSize: '0.8rem', color: '#22c55e' }}>
            Email sent (simulated).
          </p>
        )}
      </div>

      {/* Download section */}
      <div>
        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.5rem' }}>
          Download Report
        </label>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={handleDownloadPdf}
            disabled={pdfStatus === 'loading'}
            style={{
              padding: '0.5rem 1rem',
              background: pdfStatus === 'loading' ? '#d1d5db' : '#f3f4f6',
              color: pdfStatus === 'loading' ? '#9ca3af' : '#111827',
              border: '1px solid #d1d5db',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: pdfStatus === 'loading' ? 'not-allowed' : 'pointer',
            }}
          >
            {pdfStatus === 'loading' ? 'Generating…' : '⬇ PDF'}
          </button>

          <button
            onClick={handleDownloadHtml}
            disabled={htmlStatus === 'loading'}
            style={{
              padding: '0.5rem 1rem',
              background: htmlStatus === 'loading' ? '#d1d5db' : '#f3f4f6',
              color: htmlStatus === 'loading' ? '#9ca3af' : '#111827',
              border: '1px solid #d1d5db',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: htmlStatus === 'loading' ? 'not-allowed' : 'pointer',
            }}
          >
            {htmlStatus === 'loading' ? 'Generating…' : '⬇ HTML'}
          </button>
        </div>

        {pdfError && (
          <p style={{ marginTop: '0.4rem', fontSize: '0.8rem', color: '#ef4444' }}>{pdfError}</p>
        )}
        {htmlError && (
          <p style={{ marginTop: '0.4rem', fontSize: '0.8rem', color: '#ef4444' }}>{htmlError}</p>
        )}
      </div>
    </div>
  )
}
