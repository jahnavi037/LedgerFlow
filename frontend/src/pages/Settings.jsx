import { useState, useEffect } from 'react'
import { setApiKey, clearApiKey } from '../api'
import { getDashboardSummary } from '../api'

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
      setResult('✅ Connection successful. API key is valid.')
    } catch (e) {
      const status = e.response?.status
      if (status === 401) setResult('❌ 401 – Invalid or missing API key.')
      else if (status === 500) setResult('❌ 500 – API authentication not configured on server.')
      else setResult(`❌ Error: ${e.message}`)
    }
    setTesting(false)
  }

  return (
    <div className="max-w-lg space-y-6">
      <h2 className="text-xl font-bold">Settings</h2>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-gray-700">API Key</h3>
        <p className="text-xs text-gray-500">
          Your key is stored only in your browser's localStorage. It is never sent anywhere except
          to your FastAPI backend as the <code className="bg-gray-100 px-1 rounded">X-API-Key</code> header.
        </p>
        <input
          type="password"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono"
          placeholder="Paste your API key here"
          value={key}
          onChange={e => setKey(e.target.value)}
        />
        <div className="flex gap-3">
          <button
            onClick={handleSave}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm"
          >
            {saved ? '✅ Saved' : 'Save Key'}
          </button>
          <button
            onClick={handleTest}
            disabled={testing}
            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm"
          >
            {testing ? 'Testing…' : 'Test Connection'}
          </button>
          <button
            onClick={handleClear}
            className="text-red-500 text-sm px-2"
          >
            Clear
          </button>
        </div>
        {result && (
          <p className="text-sm">{result}</p>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-2">
        <h3 className="text-sm font-semibold text-gray-700">Backend URL</h3>
        <p className="text-xs text-gray-500">
          Set <code className="bg-gray-100 px-1 rounded">VITE_API_BASE_URL</code> in a <code className="bg-gray-100 px-1 rounded">.env</code> file.
          Defaults to <code className="bg-gray-100 px-1 rounded">http://localhost:8000</code> when not set.
        </p>
        <code className="block bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs">
          VITE_API_BASE_URL=https://your-production-api.com
        </code>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-xs text-yellow-800">
        <strong>Security reminder:</strong> This frontend is for the owner only. Do not share your API key.
        Before production, replace the API key with proper login authentication.
      </div>
    </div>
  )
}
