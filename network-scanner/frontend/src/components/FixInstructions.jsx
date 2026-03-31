import React from 'react'

export default function FixInstructions({ instructions }) {
  if (!instructions || instructions.length === 0) {
    return <p style={{ color: '#6b7280', fontStyle: 'italic' }}>No fix instructions available.</p>
  }

  return (
    <ol style={{ margin: '0.5rem 0 0 0', paddingLeft: '1.25rem' }}>
      {instructions.map((step, index) => (
        <li key={index} style={{ marginBottom: '0.35rem', lineHeight: '1.5' }}>
          {step}
        </li>
      ))}
    </ol>
  )
}
