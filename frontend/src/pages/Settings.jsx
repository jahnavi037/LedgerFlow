import { useState, useEffect } from 'react'
import { setApiKey, clearApiKey } from '../api'
import { getDashboardSummary } from '../api'
import PageHeader from '../components/PageHeader'

const inputStyle = {
  width: '100%',
  border: '1px solid var(--color-separator)',
  borderRadius: 'var(--radius-control)',
  padding: '9px 12px',
  fontSize: '13px',
  color: 'var(--color-text)',
  background: 'var(--color-bg)',
  outline: 'none',
  fontFamily: 'monospace',
}

const cardStyle = {
  background: 'var(--color-surface)',
  borderRadius: 'var(--radius-card)',
  boxShadow: 'var(--shadow-card)',
  border: '1px solid var(--color-separator)',
  padding: '20px',
}

const sectionTitleStyle = {
  margin: '0 0 4px',
  fontSize: '14px',
  fontWeight: '600',
  color: 'var(--color-text)',
}

const bodyTextStyle = {
  margin: '0 0 12px',
  fontSize: '12px',
  color: 'var(--color-text-secondary)',
  lineHeight: '1.5',
}

export default function Settings() {
  const [key,     setKey]     = useState('')
  const [saved,   setSaved]   = useState(false)
  const [testing, setTesting] = useState(false)
  const [result,  setResult]  = useState('')

  useEffect(() => {
    const stored = localStorage.getItem('meena_api_key') ?? ''
    setKey(stored)
  }, [])

  const handleSave = () => {
    setApiKey(key.trim())
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleClear = () => {
    clearApiKey()
    setKey('')
    setResult('')
  }

  const handleTest = async () => {
    setTesting(true); setResult('')
    try {
      await getDashboardSummary()
      setResult({ ok: true, text: 'Connection successful. API key is valid.' })
    } catch (e) {
      const status = e.response?.status
      if (status === 401)      setResult({ ok: false, text: '401 – Invalid or missing API key.' })
      else if (status === 500) setResult({ ok: false, text: '500 – API authentication not configured on server.' })
      else                     setResult({ ok: false, text: `Error: ${e.message}` })
    }
    setTesting(false)
  }

  return (
    <div style={{ maxWidth: '520px' }}>
      <PageHeader title="Settings" />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

        {/* API Key card */}
        <div style={cardStyle}>
          <h2 style={sectionTitleStyle}>API Key</h2>
          <p style={bodyTextStyle}>
            Your key is stored only in your browser's localStorage. It is never sent anywhere
            except to your FastAPI backend as the{' '}
            <code style={{ background: 'var(--color-bg)', padding: '1px 5px', borderRadius: '4px', fontSize: '11px' }}>X-API-Key</code>{' '}
            header.
          </p>

          <label htmlFor="settings-api-key" style={{
            display: 'block',
            fontSize: '11px',
            fontWeight: '500',
            color: 'var(--color-text-secondary)',
            marginBottom: '6px',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}>
            API Key
          </label>
          <input
            id="settings-api-key"
            type="password"
            style={inputStyle}
            placeholder="Paste your API key here"
            value={key}
            onChange={e => setKey(e.target.value)}
            aria-label="API key"
          />

          <div style={{ display: 'flex', gap: '10px', marginTop: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={handleSave}
              style={{
                background: 'var(--color-accent)',
                color: 'var(--color-on-accent)',
                border: 'none',
                borderRadius: 'var(--radius-control)',
                padding: '9px 16px',
                fontSize: '13px',
                fontWeight: '500',
                cursor: 'pointer',
              }}
            >
              {saved ? '✓ Saved' : 'Save Key'}
            </button>
            <button
              onClick={handleTest}
              disabled={testing}
              style={{
                background: 'var(--color-bg)',
                color: 'var(--color-text)',
                border: '1px solid var(--color-separator)',
                borderRadius: 'var(--radius-control)',
                padding: '9px 16px',
                fontSize: '13px',
                fontWeight: '500',
                cursor: testing ? 'not-allowed' : 'pointer',
                opacity: testing ? 0.6 : 1,
              }}
            >
              {testing ? 'Testing…' : 'Test Connection'}
            </button>
            <button
              onClick={handleClear}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '13px',
                color: 'var(--color-red)',
                padding: '9px 8px',
              }}
            >
              Clear
            </button>
          </div>

          {result && (
            <p style={{
              marginTop: '10px',
              fontSize: '12px',
              color: result.ok ? 'var(--color-green)' : 'var(--color-red)',
            }}>
              {result.ok ? '✓ ' : '✕ '}{result.text}
            </p>
          )}
        </div>

        {/* Backend URL card */}
        <div style={cardStyle}>
          <h2 style={sectionTitleStyle}>Backend URL</h2>
          <p style={bodyTextStyle}>
            Set{' '}
            <code style={{ background: 'var(--color-bg)', padding: '1px 5px', borderRadius: '4px', fontSize: '11px' }}>VITE_API_BASE_URL</code>{' '}
            in a{' '}
            <code style={{ background: 'var(--color-bg)', padding: '1px 5px', borderRadius: '4px', fontSize: '11px' }}>.env</code>{' '}
            file. Defaults to{' '}
            <code style={{ background: 'var(--color-bg)', padding: '1px 5px', borderRadius: '4px', fontSize: '11px' }}>http://localhost:8000</code>{' '}
            when not set.
          </p>
          <code style={{
            display: 'block',
            background: 'var(--color-bg)',
            border: '1px solid var(--color-separator)',
            borderRadius: 'var(--radius-control)',
            padding: '10px 12px',
            fontSize: '12px',
            color: 'var(--color-text)',
            fontFamily: 'monospace',
          }}>
            VITE_API_BASE_URL=https://your-production-api.com
          </code>
        </div>

        {/* Security reminder */}
        <div style={{
          background: 'rgba(255,149,0,0.08)',
          border: '1px solid rgba(255,149,0,0.25)',
          borderLeft: '4px solid var(--color-orange)',
          borderRadius: 'var(--radius-control)',
          padding: '12px 16px',
          fontSize: '12px',
          color: 'var(--color-text)',
          lineHeight: '1.5',
        }}>
          <strong>Security reminder:</strong> This frontend is for the owner only. Do not share
          your API key. Before production, replace the API key with proper login authentication.
        </div>

      </div>
    </div>
  )
}
