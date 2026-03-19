const express = require('express')
const fs = require('fs')
const path = require('path')
const cors = require('cors')

const app = express()
const PORT = 3001

app.use(cors())
app.use(express.json())

// Get projects from ~/projects/ or ~/.openclaw/workspace/projects/
app.get('/api/projects', (req, res) => {
  const projectPaths = [
    path.join(process.env.HOME, 'projects'),
    path.join(process.env.HOME, '.openclaw/workspace/projects')
  ]
  
  const projects = []
  
  for (const basePath of projectPaths) {
    if (!fs.existsSync(basePath)) continue
    
    const entries = fs.readdirSync(basePath, { withFileTypes: true })
    
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      
      const projectPath = path.join(basePath, entry.name)
      const planPath = path.join(projectPath, 'PROJECT_PLAN.md')
      
      const stats = fs.statSync(projectPath)
      
      let description = ''
      if (fs.existsSync(planPath)) {
        const content = fs.readFileSync(planPath, 'utf8')
        // Extract first paragraph after title
        const lines = content.split('\n').filter(l => l.trim())
        description = lines.slice(1, 3).join(' ').substring(0, 100)
      }
      
      projects.push({
        name: entry.name,
        path: projectPath,
        hasPlan: fs.existsSync(planPath),
        description,
        lastModified: stats.mtime.toISOString().split('T')[0]
      })
    }
  }
  
  res.json({ projects })
})

// Evolver routes
const evolverRoutes = require('./routes/evolver')
app.use('/api/evolver', evolverRoutes)

// Memory routes
const memoryRoutes = require('./routes/memory')
app.use('/api/memory', memoryRoutes)

// System routes
const systemRoutes = require('./routes/system')
app.use('/api/system', systemRoutes)

// Timeline routes
const timelineRoutes = require('./routes/timeline')
app.use('/api/timeline', timelineRoutes)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.listen(PORT, () => {
  console.log(`Dashboard API running on http://localhost:${PORT}`)
})