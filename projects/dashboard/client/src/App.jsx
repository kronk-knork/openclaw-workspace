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
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem('dashboard-theme')
    if (stored) return stored
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('dashboard-theme', theme)
  }, [theme])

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

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark')
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-slate-900 text-gray-100' : 'bg-slate-100 text-gray-900'}`}>
      {/* Sidebar */}
      <div className={`fixed left-0 top-0 h-full w-64 ${theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-slate-200 border-slate-300'}`}>
        <div className="p-6 flex items-center justify-between">
          <div>
            <h1 className={`text-xl font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>OpenClaw</h1>
            <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Dashboard</p>
          </div>
          <button
            onClick={toggleTheme}
            className={`p-2 rounded-lg ${theme === 'dark' ? 'hover:bg-slate-700 text-yellow-400' : 'hover:bg-slate-300 text-slate-700'}`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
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
                  : theme === 'dark'
                    ? 'text-gray-300 hover:bg-slate-700'
                    : 'text-gray-700 hover:bg-slate-300'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div className={`ml-64 p-8 ${theme === 'dark' ? 'bg-slate-900' : 'bg-slate-100'}`}>
        {activeTab === 'projects' && <ProjectsView projects={projects} loading={loading} theme={theme} />}
        {activeTab === 'timeline' && <TimelineView theme={theme} />}
        {activeTab === 'evolver' && <EvolverView theme={theme} />}
        {activeTab === 'memory' && <MemoryView theme={theme} />}
        {activeTab === 'system' && <SystemView theme={theme} />}
      </div>
    </div>
  )
}

export default App