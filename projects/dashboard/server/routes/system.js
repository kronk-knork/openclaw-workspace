const express = require('express')
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const router = express.Router()

const WORKSPACE_DIR = path.join(process.env.HOME, '.openclaw/workspace')

// Get system health
router.get('/health', (req, res) => {
  try {
    // Disk usage
    const diskOutput = execSync('df -h ~', { encoding: 'utf8' })
    const diskLines = diskOutput.trim().split('\n')
    const diskInfo = diskLines[1]?.split(/\s+/) || []
    const disk = {
      total: diskInfo[1] || 'Unknown',
      used: diskInfo[2] || 'Unknown',
      available: diskInfo[3] || 'Unknown',
      percent: parseInt(diskInfo[4]?.replace('%', '')) || 0
    }

    // Memory usage
    let memory = { total: 'Unknown', used: 'Unknown', free: 'Unknown', percent: 0 }
    try {
      const memOutput = execSync('free -m', { encoding: 'utf8' })
      const memLines = memOutput.trim().split('\n')
      const memInfo = memLines[1]?.split(/\s+/) || []
      const total = parseInt(memInfo[1]) || 1
      const used = parseInt(memInfo[2]) || 0
      memory = {
        total: total + ' MB',
        used: used + ' MB',
        free: memInfo[3] + ' MB',
        percent: Math.round((used / total) * 100)
      }
    } catch {}

    // Uptime
    let uptime = 'Unknown'
    try {
      const uptimeOutput = execSync('uptime -p', { encoding: 'utf8' })
      uptime = uptimeOutput.trim().replace('up ', '')
    } catch {
      try {
        const uptimeSec = parseFloat(fs.readFileSync('/proc/uptime', 'utf8').split(' ')[0])
        const days = Math.floor(uptimeSec / 86400)
        const hours = Math.floor((uptimeSec % 86400) / 3600)
        const mins = Math.floor((uptimeSec % 3600) / 60)
        uptime = `${days} days, ${hours} hours, ${mins} minutes`
      } catch {}
    }

    // Load average
    let loadAvg = [0, 0, 0]
    try {
      const loadavg = fs.readFileSync('/proc/loadavg', 'utf8').split(' ')
      loadAvg = [parseFloat(loadavg[0]), parseFloat(loadavg[1]), parseFloat(loadavg[2])]
    } catch {}

    res.json({
      disk,
      memory,
      uptime,
      loadAvg,
      timestamp: new Date().toISOString()
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get cron status
router.get('/cron', (req, res) => {
  try {
    const crontab = execSync('crontab -l', { encoding: 'utf8' })
    const jobs = crontab.split('\n')
      .filter(line => line.trim() && !line.startsWith('#'))
      .map(line => {
        const parts = line.split(/\s+/)
        const schedule = parts.slice(0, 5).join(' ')
        const command = parts.slice(5).join(' ')
        return { schedule, command: command.substring(0, 100) }
      })

    res.json({
      active: jobs.length > 0,
      jobCount: jobs.length,
      jobs
    })
  } catch (err) {
    res.json({ active: false, jobCount: 0, jobs: [], error: 'No crontab' })
  }
})

// Get git status
router.get('/git', (req, res) => {
  try {
    const status = execSync('git status --short', { 
      cwd: WORKSPACE_DIR,
      encoding: 'utf8' 
    })
    
    let branch = 'Unknown'
    try {
      const branchOutput = execSync('git branch --show-current', {
        cwd: WORKSPACE_DIR,
        encoding: 'utf8'
      })
      branch = branchOutput.trim()
    } catch {}

    const changes = status.trim().split('\n').filter(l => l.trim())
    
    res.json({
      branch,
      clean: changes.length === 0,
      changes: changes.length,
      files: changes.map(line => ({
        status: line.substring(0, 2).trim(),
        file: line.substring(3).trim()
      }))
    })
  } catch (err) {
    res.json({ branch: 'Unknown', clean: true, changes: 0, files: [], error: err.message })
  }
})

// Quick actions
router.post('/action', (req, res) => {
  const { action } = req.body
  
  if (action === 'evolver') {
    try {
      const evolverPath = path.join(process.env.HOME, '.openclaw/workspace/skills/capability-evolver')
      execSync(`cd ${evolverPath} && node index.js >> ~/.evomap/evolver.log 2>&1 &`, { 
        encoding: 'utf8',
        timeout: 5000
      })
      res.json({ success: true, message: 'Evolver started in background' })
    } catch (err) {
      res.status(500).json({ success: false, error: err.message })
    }
  } else if (action === 'git-status') {
    res.json({ success: true, message: 'Refresh page to see updated git status' })
  } else {
    res.status(400).json({ success: false, error: 'Unknown action' })
  }
})

module.exports = router