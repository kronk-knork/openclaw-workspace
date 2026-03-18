import { useState, useEffect } from 'react'

function MemoryView() {
  const [files, setFiles] = useState([])
  const [selectedFile, setSelectedFile] = useState(null)
  const [content, setContent] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/memory/files')
      .then(r => r.json())
      .then(data => {
        setFiles(data.files || [])
        setLoading(false)
      })
      .catch(err => {
        console.error('Failed to fetch memory files:', err)
        setLoading(false)
      })
  }, [])

  const loadFile = (name) => {
    fetch(`/api/memory/file/${encodeURIComponent(name).replace(/%2F/g, '/')}`)
      .then(r => r.json())
      .then(data => {
        setSelectedFile(data)
        setContent(data.content)
        setSearchResults(null)
      })
      .catch(err => console.error('Failed to load file:', err))
  }

  const handleSearch = (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    
    fetch(`/api/memory/search?q=${encodeURIComponent(searchQuery)}`)
      .then(r => r.json())
      .then(data => {
        setSearchResults(data)
        setSelectedFile(null)
        setContent('')
      })
      .catch(err => console.error('Search failed:', err))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading memory files...</div>
      </div>
    )
  }

  const formatDate = (iso) => {
    if (!iso) return ''
    const d = new Date(iso)
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString()
  }

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <div className="flex h-[calc(100vh-8rem)]">
      {/* Sidebar */}
      <div className="w-80 bg-slate-800 border-r border-slate-700 flex flex-col">
        <div className="p-4 border-b border-slate-700">
          <h3 className="font-semibold mb-3">Memory Files</h3>
          
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search memory..."
              className="flex-1 bg-slate-700 border border-slate-600 rounded px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded text-sm"
            >
              🔍
            </button>
          </form>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {files.map(file => (
            <button
              key={file.name}
              onClick={() => loadFile(file.name)}
              className={`w-full text-left p-4 border-b border-slate-700 hover:bg-slate-700 transition-colors ${
                selectedFile?.name === file.name ? 'bg-slate-700 border-l-4 border-l-blue-500' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium truncate">{file.name}</span>
                <span className={`text-xs px-2 py-1 rounded ${
                  file.type === 'main' ? 'bg-purple-900 text-purple-300' : 'bg-blue-900 text-blue-300'
                }`}>
                  {file.type}
                </span>
              </div>
              <div className="text-xs text-gray-400 mt-1">
                {formatSize(file.size)} • {formatDate(file.modified)}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 bg-slate-900 overflow-y-auto p-6">
        {searchResults ? (
          <div>
            <h3 className="text-lg font-semibold mb-4">
              Search Results for "{searchResults.query}"
            </h3>
            
            {searchResults.results?.length > 0 ? (
              <div className="space-y-4">
                {searchResults.results.map((result, i) => (
                  <div key={i} className="bg-slate-800 rounded-lg p-4 border border-slate-700">
                    <div className="flex items-center justify-between mb-2">
                      <button
                        onClick={() => loadFile(result.file)}
                        className="font-medium text-blue-400 hover:text-blue-300"
                      >
                        {result.file}
                      </button>
                      <span className="text-xs text-gray-400">{result.matches.length} matches</span>
                    </div>
                    
                    <div className="space-y-1">
                      {result.matches.map((match, j) => (
                        <div key={j} className="text-sm text-gray-300 font-mono bg-slate-900 rounded p-2">
                          <span className="text-gray-500">{match.lineNum}:</span> {match.line}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-gray-400">No results found</div>
            )}
          </div>
        ) : selectedFile ? (
          <div>
            <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-700">
              <div>
                <h3 className="text-lg font-semibold">{selectedFile.name}</h3>
                <div className="text-sm text-gray-400">
                  {formatSize(selectedFile.size)} • Last modified: {formatDate(selectedFile.modified)}
                </div>
              </div>
            </div>
            
            <pre className="whitespace-pre-wrap text-gray-300 font-mono text-sm leading-relaxed">
              {content}
            </pre>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500">
            Select a file or search to view content
          </div>
        )}
      </div>
    </div>
  )
}

export default MemoryView