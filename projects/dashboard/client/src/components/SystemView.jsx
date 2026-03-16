import { useState, useEffect } from 'react'

function SystemView() {
  const [health, setHealth] = useState(null)
  const [cron, setCron] = useState(null)
  const [git, setGit] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionStatus, setActionStatus] = useState('')

  useEffect(() => {
    Promise.all([
      fetch('/api/system/health').then(r => r.json()),
      fetch('/api/system/cron').then(r => r.json()),
      fetch('/api/system/git').then(r => r.json())
    ])
      .then(([healthData, cronData, gitData]) => {
        setHealth(healthData)
        setCron(cronData)
        setGit(gitData)
        setLoading(false)
      })
      .catch(err => {
        console.error('Failed to fetch system data:', err)
        setLoading(false)
      })
  }, [])

  const runAction = async (action) => {
    setActionStatus(`Running ${action}...`)
    try {
      const res = await fetch('/api/system/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      })
      const data = await res.json()
      setActionStatus(data.message || data.error)
      setTimeout(() => setActionStatus(''), 3000)
    } catch (err) {
      setActionStatus('Action failed: ' + err.message)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading system data...</div>
      </div>
    )
  }

  const getDiskColor = (percent) => {
    if (percent < 70) return 'bg-green-500'
    if (percent < 85) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const getMemoryColor = (percent) => {
    if (percent < 60) return 'bg-green-500'
    if (percent < 80) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  return (
    <div className="space-y-6">
      {/* Action Status */}
      {actionStatus && (
        <div className="bg-blue-900 text-blue-100 px-4 py-2 rounded-lg">
          {actionStatus}
        </div>
      )}

      {/* System Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Disk Usage */}
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <span className="text-gray-400">💾 Disk Usage</span>
            <span className={`text-lg font-bold ${
              health?.disk?.percent > 85 ? 'text-red-400' : 'text-green-400'
            }`}>
              {health?.disk?.percent || 0}%
            </span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-2 mb-4">
            <div
              className={`h-2 rounded-full ${getDiskColor(health?.disk?.percent || 0)}`}
              style={{ width: `${health?.disk?.percent || 0}%` }}
            />
          </div>
          
          <div className="text-sm text-gray-400">
            {health?.disk?.used || '0'} / {health?.disk?.total || '0'} used
          </div>
        </div>

        {/* Memory Usage */}
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <span className="text-gray-400">🧠 Memory</span>
            <span className={`text-lg font-bold ${
              health?.memory?.percent > 80 ? 'text-red-400' : 'text-green-400'
            }`}>
              {health?.memory?.percent || 0}%
            </span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-2 mb-4">
            <div
              className={`h-2 rounded-full ${getMemoryColor(health?.memory?.percent || 0)}`}
              style={{ width: `${health?.memory?.percent || 0}%` }}
            />
          </div>
          
          <div className="text-sm text-gray-400">
            {health?.memory?.used || '0'} / {health?.memory?.total || '0'}
          </div>
        </div>

        {/* Uptime */}
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="text-gray-400 mb-2">⏱️ Uptime</div>
          <div className="text-lg font-semibold">{health?.uptime || 'Unknown'}</div>
          <div className="text-sm text-gray-400 mt-2">
            Load: {health?.loadAvg?.map(l => l.toFixed(2)).join(', ') || 'N/A'}
          </div>
        </div>

        {/* Cron Status */}
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400">⏰ Cron Jobs</span>
            <span className={`px-2 py-1 rounded text-xs ${
              cron?.active ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
            }`}>
              {cron?.active ? 'Active' : 'Inactive'}
            </span>
          </div>
          
          <div className="text-lg font-semibold">{cron?.jobCount || 0} jobs</div>
          
          <div className="text-sm text-gray-400 mt-2 truncate">
            {cron?.jobs?.[0]?.command?.substring(0, 40) || 'No jobs'}...
          </div>
        </div>
      </div>

      {/* Git Status */}
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold">📁 Git Status</h3>
            <div className="text-sm text-gray-400">Branch: {git?.branch || 'Unknown'}</div>
          </div>
          
          <span className={`px-3 py-1 rounded-full text-sm ${
            git?.clean ? 'bg-green-900 text-green-300' : 'bg-yellow-900 text-yellow-300'
          }`}>
            {git?.clean ? 'Clean' : `${git?.changes || 0} changes`}
          </span>
        </div>
        
        {!git?.clean && git?.files?.length > 0 && (
          <div className="space-y-1">
            {git.files.slice(0, 10).map((file, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <span className={`font-mono ${
                  file.status === 'M' ? 'text-yellow-400' :
                  file.status === 'A' ? 'text-green-400' :
                  file.status === 'D' ? 'text-red-400' : 'text-gray-400'
                }`}>
                  {file.status}
                </span>
                <span className="text-gray-300 truncate">{file.file}</span>
              </div>
            ))}
            {git.files.length > 10 && (
              <div className="text-gray-500 text-sm">...and {git.files.length - 10} more</div>
            )}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
        <h3 className="text-lg font-semibold mb-4">⚡ Quick Actions</h3>
        
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => runAction('evolver')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            🧬 Run Evolver Now
          </button>
          
          <button
            onClick={() => window.location.reload()}
            className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg transition-colors"
          >
            🔄 Refresh Data
          </button>
        </div>
      </div>
    </div>
  )
}

export default SystemView