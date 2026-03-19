const express = require('express')
const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

const router = express.Router()

const WORKSPACE_DIR = path.join(process.env.HOME, '.openclaw/workspace')
const MEMORY_DIR = path.join(WORKSPACE_DIR, 'memory')
const EVOLVER_ASSETS = path.join(WORKSPACE_DIR, 'skills/capability-evolver/assets/gep')
const EVOLVER_LOG = path.join(process.env.HOME, '.evomap/evolver.log')

// Get unified timeline of recent activity
router.get('/', (req, res) => {
  try {
    const events = []
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days

    // 1. Evolver events from events.jsonl
    try {
      const eventsPath = path.join(EVOLVER_ASSETS, 'events.jsonl')
      if (fs.existsSync(eventsPath)) {
        const content = fs.readFileSync(eventsPath, 'utf8')
        const lines = content.split('\n').filter(l => l.trim())
        
        for (const line of lines.slice(-50)) {
          try {
            const event = JSON.parse(line)
            if (new Date(event.timestamp) >= since) {
              events.push({
                id: event.id || `evt_${Date.now()}`,
                timestamp: event.timestamp,
                type: 'evolver',
                icon: '🧬',
                title: `Evolver: ${event.intent || 'Unknown'}`,
                description: event.outcome?.status === 'success' ? 'Success' : 'Failed',
                status: event.outcome?.status || 'unknown',
                link: null
              })
            }
          } catch {}
        }
      }
    } catch (err) {
      console.error('Error reading evolver events:', err)
    }

    // 2. Memory files created/modified
    try {
      if (fs.existsSync(MEMORY_DIR)) {
        const scanDir = (dir, prefix = '') => {
          const entries = fs.readdirSync(dir, { withFileTypes: true })
          for (const entry of entries) {
            const fullPath = path.join(dir, entry.name)
            const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name
            
            if (entry.isDirectory()) {
              scanDir(fullPath, relativePath)
            } else if (entry.name.endsWith('.md')) {
              const stats = fs.statSync(fullPath)
              if (stats.mtime >= since) {
                events.push({
                  id: `mem_${stats.mtime.getTime()}`,
                  timestamp: stats.mtime.toISOString(),
                  type: 'memory',
                  icon: '📝',
                  title: `Memory: ${relativePath}`,
                  description: `${(stats.size / 1024).toFixed(1)} KB`,
                  status: 'info',
                  link: `/api/memory/file/${encodeURIComponent(relativePath)}`
                })
              }
            }
          }
        }
        scanDir(MEMORY_DIR)
      }
    } catch (err) {
      console.error('Error reading memory files:', err)
    }

    // 3. Git commits
    try {
      const gitLog = execSync('git log --since="7 days ago" --format="%H|%ci|%s"', {
        cwd: WORKSPACE_DIR,
        encoding: 'utf8',
        timeout: 5000
      })
      
      const lines = gitLog.trim().split('\n').filter(l => l.trim())
      for (const line of lines) {
        const [hash, date, ...msgParts] = line.split('|')
        const message = msgParts.join('|')
        if (hash && date) {
          events.push({
            id: `git_${hash.substring(0, 8)}`,
            timestamp: new Date(date).toISOString(),
            type: 'git',
            icon: '💾',
            title: `Commit: ${message.substring(0, 50)}${message.length > 50 ? '...' : ''}`,
            description: hash.substring(0, 8),
            status: 'info',
            link: null
          })
        }
      }
    } catch (err) {
      // Git may not be initialized or have no commits
    }

    // 4. Evolver log entries (recent runs)
    try {
      if (fs.existsSync(EVOLVER_LOG)) {
        const content = fs.readFileSync(EVOLVER_LOG, 'utf8')
        const lines = content.split('\n').filter(l => l.includes('Starting capability evolver'))
        
        for (const line of lines.slice(-10)) {
          const match = line.match(/\[(.*?)\]/)
          if (match) {
            const timestamp = new Date(match[1])
            if (timestamp >= since) {
              events.push({
                id: `log_${timestamp.getTime()}`,
                timestamp: timestamp.toISOString(),
                type: 'system',
                icon: '⚡',
                title: 'Evolver Started',
                description: 'Auto-triggered run',
                status: 'info',
                link: null
              })
            }
          }
        }
      }
    } catch (err) {
      console.error('Error reading evolver log:', err)
    }

    // Sort by timestamp descending
    events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))

    // Group by day
    const grouped = {}
    for (const event of events) {
      const date = new Date(event.timestamp).toISOString().split('T')[0]
      if (!grouped[date]) {
        grouped[date] = []
      }
      grouped[date].push(event)
    }

    res.json({
      events: events.slice(0, 100),
      grouped,
      count: events.length,
      since: since.toISOString()
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
