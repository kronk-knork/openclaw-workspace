import { useState, useEffect } from 'react'

function EvolverView() {
  const [status, setStatus] = useState(null)
  const [events, setEvents] = useState([])
  const [log, setLog] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Fetch all evolver data
    Promise.all([
      fetch('/api/evolver/status').then(r => r.json()),
      fetch('/api/evolver/events').then(r => r.json()),
      fetch('/api/evolver/log').then(r => r.json())
    ])
      .then(([statusData, eventsData, logData]) => {
        setStatus(statusData)
        setEvents(eventsData.events || [])
        setLog(logData.log || '')
        setLoading(false)
      })
      .catch(err => {
        console.error('Failed to fetch evolver data:', err)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading evolver data...</div>
      </div>
    )
  }

  const formatDate = (iso) => {
    if (!iso) return 'Never'
    const d = new Date(iso)
    return d.toLocaleString()
  }

  const timeAgo = (iso) => {
    if (!iso) return ''
    const diff = Date.now() - new Date(iso).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h ago`
    return `${Math.floor(hours / 24)}d ago`
  }

  return (
    <div className="space-y-6">
      {/* Status Card */}
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
        <h2 className="text-xl font-bold mb-4">Evolver Status</h2>
        
        {status?.lastRun ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-700 rounded p-4">
              <div className="text-sm text-gray-400">Last Run</div>
              <div className="text-lg font-semibold">{timeAgo(status.lastRun.timestamp)}</div>
              <div className="text-xs text-gray-500">{formatDate(status.lastRun.timestamp)}</div>
            </div>
            
            <div className="bg-slate-700 rounded p-4">
              <div className="text-sm text-gray-400">Gene Used</div>
              <div className="text-lg font-semibold text-blue-300 truncate">{status.lastRun.gene?.replace('gene_', '') || 'Unknown'}</div>
            </div>
            
            <div className="bg-slate-700 rounded p-4">
              <div className="text-sm text-gray-400">Signals Found</div>
              <div className="text-lg font-semibold">{status.lastRun.signals}</div>
            </div>
            
            <div className="bg-slate-700 rounded p-4">
              <div className="text-sm text-gray-400">Total Events</div>
              <div className="text-lg font-semibold">{status.totalEvents}</div>
            </div>
          </div>
        ) : (
          <div className="text-gray-400">No evolver runs found yet</div>
        )}
      </div>

      {/* Recent Events */}
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
        <h3 className="text-lg font-semibold mb-4">Recent Events</h3>
        
        {events.length > 0 ? (
          <div className="space-y-2">
            {events.map((event, i) => (
              <div key={i} className="flex items-center justify-between bg-slate-700 rounded p-3">
                <div className="flex items-center gap-3">
                  <span className={`w-2 h-2 rounded-full ${
                    event.status === 'success' ? 'bg-green-400' : 'bg-red-400'
                  }`}></span>
                  <div>
                    <div className="font-medium">{event.intent || 'Unknown'}</div>
                    <div className="text-sm text-gray-400">{event.type}</div>
                  </div>
                </div>
                <div className="text-sm text-gray-400">{timeAgo(event.timestamp)}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-gray-400">No events recorded yet</div>
        )}
      </div>

      {/* Log Preview */}
      {log && (
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <h3 className="text-lg font-semibold mb-4">Log Preview (last 50 lines)</h3>
          <pre className="bg-slate-900 rounded p-4 text-xs text-gray-300 overflow-x-auto max-h-96 overflow-y-auto">
            {log}
          </pre>
        </div>
      )}
    </div>
  )
}

export default EvolverView