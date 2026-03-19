function ProjectsView({ projects, loading, theme = 'dark' }) {
  const isDark = theme === 'dark'
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className={isDark ? 'text-gray-400' : 'text-gray-500'}>Loading projects...</div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Projects</h2>
        <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>{projects.length} total</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map(project => (
          <div
            key={project.name}
            className={`${isDark ? 'bg-slate-800 border-slate-700 hover:border-blue-500' : 'bg-white border-slate-300 hover:border-blue-500'} rounded-lg p-6 border transition-colors`}
          >
            <div className="flex items-start justify-between mb-4">
              <h3 className={`text-lg font-semibold ${isDark ? 'text-blue-300' : 'text-blue-600'}`}>{project.name}</h3>
              <span className={`px-2 py-1 text-xs rounded-full ${
                project.hasPlan
                  ? isDark ? 'bg-green-900 text-green-300' : 'bg-green-100 text-green-700'
                  : isDark ? 'bg-yellow-900 text-yellow-300' : 'bg-yellow-100 text-yellow-700'
              }`}>
                {project.hasPlan ? 'Planned' : 'No Plan'}
              </span>
            </div>
            
            <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm mb-4 line-clamp-2`}>
              {project.description || 'No description available'}
            </p>
            
            <div className={`flex items-center justify-between text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
              <span>Modified: {project.lastModified}</span>
              <a
                href={`file://${project.path}`}
                className={isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-700'}
                onClick={(e) => {
                  e.preventDefault()
                  alert('Open: ' + project.path)
                }}
              >
                Open →
              </a>
            </div>
          </div>
        ))}
      </div>

      {projects.length === 0 && (
        <div className={`text-center py-12 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          <p>No projects found in ~/projects/</p>
          <p className={`text-sm mt-2 ${isDark ? 'text-gray-600' : 'text-gray-500'}`}>Create a folder with a PROJECT_PLAN.md file</p>
        </div>
      )}
    </div>
  )
}

export default ProjectsView
