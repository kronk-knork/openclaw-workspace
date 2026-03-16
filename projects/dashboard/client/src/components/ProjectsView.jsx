function ProjectsView({ projects, loading }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading projects...</div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Projects</h2>
        <span className="text-gray-400">{projects.length} total</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map(project => (
          <div
            key={project.name}
            className="bg-slate-800 rounded-lg p-6 border border-slate-700 hover:border-blue-500 transition-colors"
          >
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-lg font-semibold text-blue-300">{project.name}</h3>
              <span className={`px-2 py-1 text-xs rounded-full ${
                project.hasPlan
                  ? 'bg-green-900 text-green-300'
                  : 'bg-yellow-900 text-yellow-300'
              }`}>
                {project.hasPlan ? 'Planned' : 'No Plan'}
              </span>
            </div>
            
            <p className="text-gray-400 text-sm mb-4 line-clamp-2">
              {project.description || 'No description available'}
            </p>
            
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Modified: {project.lastModified}</span>
              <a
                href={`file://${project.path}`}
                className="text-blue-400 hover:text-blue-300"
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
        <div className="text-center py-12 text-gray-500">
          <p>No projects found in ~/projects/</p>
          <p className="text-sm mt-2">Create a folder with a PROJECT_PLAN.md file</p>
        </div>
      )}
    </div>
  )
}

export default ProjectsView