import { useState, useEffect } from 'react'
import ProjectsView from './components/ProjectsView'
import EvolverView from './components/EvolverView'
import MemoryView from './components/MemoryView'
import SystemView from './components/SystemView'
import TimelineView from './components/TimelineView'

function App() {
  const [activeTab, setActiveTab] = useState('projects')
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/projects')
      .then(res => res.json())
      .then(data => {
        setProjects(data.projects || [])
        setLoading(false)
      })
      .catch(err => {
        console.error('Failed to fetch projects:', err)
        setLoading(false)
      })
  }, [])

  return (
    <div className="min-h-screen bg-slate-900 text-gray-100">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-64 bg-slate-800 border-r border-slate-700">
        <div className="p-6">
          <h1 className="text-xl font-bold text-blue-400">OpenClaw</h1>
          <p className="text-sm text-gray-400 mt-1">Dashboard</p>
        </div>
        <nav className="px-4">
          {[
            { id: 'projects', label: 'Projects', icon: '📁' },
            { id: 'timeline', label: 'Timeline', icon: '📅' },
            { id: 'evolver', label: 'Evolver', icon: '🧬' },
            { id: 'memory', label: 'Memory', icon: '🧠' },
            { id: 'system', label: 'System', icon: '⚙️' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-slate-700'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        {activeTab === 'projects' && <ProjectsView projects={projects} loading={loading} />}
        {activeTab === 'timeline' && <TimelineView />}
        {activeTab === 'evolver' && <EvolverView />}
        {activeTab === 'memory' && <MemoryView />}
        {activeTab === 'system' && <SystemView />}
      </div>
    </div>
  )
}

export default App