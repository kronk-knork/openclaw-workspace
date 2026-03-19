import { useState, useEffect } from 'react'

function TimelineView({ theme = 'dark' }) {
  const isDark = theme === 'dark'
  const [events, setEvents] = useState([])
  const [grouped, setGrouped] = useState({})
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetch('/api/timeline')
      .then(r => r.json())
      .then(data => {
        setEvents(data.events || [])
        setGrouped(data.grouped || {})
        setLoading(false)
      })
      .catch(err => {
        console.error('Failed to fetch timeline:', err)
        setLoading(false)
      })
  }, [])

  const formatDate = (iso) => {
    const d = new Date(iso)
    const today = new Date().toISOString().split('T')[0]
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    
    const dateStr = d.toISOString().split('T')[0]
    if (dateStr === today) return 'Today'
    if (dateStr === yesterday) return 'Yesterday'
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
  }

  const formatTime = (iso) => {
    const d = new Date(iso)
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }

  const timeAgo = (iso) => {
    const diff = Date.now() - new Date(iso).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h ago`
    return `${Math.floor(hours / 24)}d ago`
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return 'bg-green-500'
      case 'failed': return 'bg-red-500'
      case 'error': return 'bg-red-400'
      default: return 'bg-blue-500'
    }
  }

  const getTypeColor = (type) => {
    switch (type) {
      case 'evolver': return 'text-purple-400 border-purple-500'
      case 'memory': return 'text-blue-400 border-blue-500'
      case 'git': return 'text-green-400 border-green-500'
      case 'system': return 'text-yellow-400 border-yellow-500'
      default: return 'text-gray-400 border-gray-500'
    }
  }

  const filteredEvents = filter === 'all' 
    ? events 
    : events.filter(e => e.type === filter)

  const filteredGrouped = {}
  for (const [date, dayEvents] of Object.entries(grouped)) {
    const filtered = filter === 'all' 
      ? dayEvents 
      : dayEvents.filter(e => e.type === filter)
    if (filtered.length > 0) {
      filteredGrouped[date] = filtered
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className={isDark ? 'text-gray-400' : 'text-gray-500'}>Loading timeline...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Activity Timeline</h2>
          <p className={`${isDark ? 'text-gray-400' : 'text-gray-500'} text-sm mt-1`}>
            {events.length} events in the last 7 days
          </p>
        </div>
        
        {/* Filter buttons */}
        <div className="flex gap-2">
          {[
            { id: 'all', label: 'All', icon: '📊' },
            { id: 'evolver', label: 'Evolver', icon: '🧬' },
            { id: 'memory', label: 'Memory', icon: '📝' },
            { id: 'git', label: 'Git', icon: '💾' },
            { id: 'system', label: 'System', icon: '⚡' },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                filter === f.id
                  ? 'bg-blue-600 text-white'
                  : isDark
                    ? 'bg-slate-700 text-gray-300 hover:bg-slate-600'
                    : 'bg-slate-200 text-gray-700 hover:bg-slate-300'
              }`}
            >
              <span className="mr-1">{f.icon}</span>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { type: 'evolver', label: 'Evolver Runs', icon: '🧬' },
          { type: 'memory', label: 'Memory Updates', icon: '📝' },
          { type: 'git', label: 'Git Commits', icon: '💾' },
          { type: 'system', label: 'System Events', icon: '⚡' },
        ].map(stat => {
          const count = events.filter(e => e.type === stat.type).length
          return (
            <div key={stat.type} className={`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-300'} rounded-lg p-4 border`}>
              <div className={`flex items-center gap-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                <span>{stat.icon}</span>
                <span>{stat.label}</span>
              </div>
              <div className={`text-2xl font-bold mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{count}</div>
            </div>
          )
        })}
      </div>

      {/* Timeline */}
      <div className="space-y-8">
        {Object.entries(filteredGrouped)
          .sort((a, b) => b[0].localeCompare(a[0]))
          .map(([date, dayEvents]) => (
            <div key={date}>
              <h3 className={`text-lg font-semibold mb-4 sticky top-0 py-2 ${isDark ? 'text-gray-300 bg-slate-900' : 'text-gray-700 bg-slate-100'}`}>
                {formatDate(date)}
              </h3>
              
              <div className="space-y-3">
                {dayEvents.map((event, i) => (
                  <div
                    key={`${event.id}_${i}`}
                    className={`flex items-start gap-4 p-4 rounded-lg border-l-4 transition-colors ${isDark ? 'bg-slate-800 hover:bg-slate-750' : 'bg-white hover:bg-slate-50'} ${getTypeColor(event.type)}`}
                  >
                    {/* Icon */}
                    <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-xl ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                      {event.icon}
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className={`font-medium truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>{event.title}</h4>
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${getStatusColor(event.status)}`}></span>
                          <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{formatTime(event.timestamp)}</span>
                        </div>
                      </div>
                      
                      <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{event.description}</p>
                      
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`text-xs px-2 py-1 rounded ${isDark ? 'bg-slate-700' : 'bg-slate-200'} ${getTypeColor(event.type)}`}>
                          {event.type}
                        </span>
                        <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{timeAgo(event.timestamp)}</span>
                        {event.link && (
                          <button 
                            onClick={() => alert('Open: ' + event.link)}
                            className="text-xs text-blue-400 hover:text-blue-300"
                          >
                            View →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        
        {Object.keys(filteredGrouped).length === 0 && (
          <div className={`text-center py-12 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
            <p className="text-4xl mb-4">📭</p>
            <p>No events found for the selected filter</p>
            <p className={`text-sm mt-2 ${isDark ? 'text-gray-600' : 'text-gray-500'}`}>Try a different filter or check back later</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default TimelineView
