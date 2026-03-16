const express = require('express')
const fs = require('fs')
const path = require('path')
const router = express.Router()

const EVOLUTION_DIR = path.join(process.env.HOME, '.openclaw/workspace/memory/evolution')
const EVOLVER_ASSETS = path.join(process.env.HOME, '.openclaw/workspace/skills/capability-evolver/assets/gep')
const EVOLVER_LOG = path.join(process.env.HOME, '.evomap/evolver.log')

// Get evolver status
router.get('/status', (req, res) => {
  try {
    const statePath = path.join(EVOLUTION_DIR, 'evolution_solidify_state.json')
    let lastRun = null
    
    if (fs.existsSync(statePath)) {
      const state = JSON.parse(fs.readFileSync(statePath, 'utf8'))
      if (state.last_run) {
        lastRun = {
          runId: state.last_run.run_id,
          timestamp: state.last_run.created_at,
          gene: state.last_run.selected_gene_id,
          signals: state.last_run.signals?.length || 0
        }
      }
    }
    
    // Count total events
    let totalEvents = 0
    const eventsPath = path.join(EVOLVER_ASSETS, 'events.jsonl')
    if (fs.existsSync(eventsPath)) {
      const content = fs.readFileSync(eventsPath, 'utf8')
      totalEvents = content.split('\n').filter(l => l.trim()).length
    }
    
    // Check if log exists
    const hasLog = fs.existsSync(EVOLVER_LOG)
    
    res.json({
      lastRun,
      totalEvents,
      hasLog,
      logPath: hasLog ? EVOLVER_LOG : null
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get recent events
router.get('/events', (req, res) => {
  try {
    const events = []
    const eventsPath = path.join(EVOLVER_ASSETS, 'events.jsonl')
    
    if (fs.existsSync(eventsPath)) {
      const content = fs.readFileSync(eventsPath, 'utf8')
      const lines = content.split('\n').filter(l => l.trim()).slice(-20)
      
      for (const line of lines) {
        try {
          const event = JSON.parse(line)
          events.push({
            id: event.id || 'unknown',
            timestamp: event.timestamp,
            type: event.type,
            intent: event.intent,
            status: event.outcome?.status || 'unknown'
          })
        } catch {}
      }
    }
    
    res.json({ events: events.reverse() })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get log preview
router.get('/log', (req, res) => {
  try {
    if (!fs.existsSync(EVOLVER_LOG)) {
      return res.json({ log: 'No log file found', lines: 0 })
    }
    
    const content = fs.readFileSync(EVOLVER_LOG, 'utf8')
    const lines = content.split('\n').slice(-50)
    
    res.json({
      log: lines.join('\n'),
      lines: lines.length,
      totalLines: content.split('\n').length
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router