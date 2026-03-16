const express = require('express')
const fs = require('fs')
const path = require('path')
const router = express.Router()

const MEMORY_DIR = path.join(process.env.HOME, '.openclaw/workspace/memory')
const MAIN_MEMORY = path.join(process.env.HOME, '.openclaw/workspace/MEMORY.md')

// List memory files
router.get('/files', (req, res) => {
  try {
    const files = []
    
    // Daily memory files
    if (fs.existsSync(MEMORY_DIR)) {
      const entries = fs.readdirSync(MEMORY_DIR)
      for (const entry of entries) {
        if (entry.endsWith('.md')) {
          const filePath = path.join(MEMORY_DIR, entry)
          const stats = fs.statSync(filePath)
          files.push({
            name: entry,
            path: filePath,
            type: 'daily',
            date: entry.replace('.md', ''),
            size: stats.size,
            modified: stats.mtime.toISOString()
          })
        }
      }
    }
    
    // Main MEMORY.md
    if (fs.existsSync(MAIN_MEMORY)) {
      const stats = fs.statSync(MAIN_MEMORY)
      files.unshift({
        name: 'MEMORY.md',
        path: MAIN_MEMORY,
        type: 'main',
        date: 'Long-term',
        size: stats.size,
        modified: stats.mtime.toISOString()
      })
    }
    
    // Sort by modified date, newest first
    files.sort((a, b) => new Date(b.modified) - new Date(a.modified))
    
    res.json({ files })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get file content
router.get('/file/:name', (req, res) => {
  try {
    const fileName = req.params.name
    let filePath
    
    if (fileName === 'MEMORY.md') {
      filePath = MAIN_MEMORY
    } else {
      filePath = path.join(MEMORY_DIR, fileName)
    }
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found' })
    }
    
    const content = fs.readFileSync(filePath, 'utf8')
    const stats = fs.statSync(filePath)
    
    res.json({
      name: fileName,
      content,
      size: stats.size,
      modified: stats.mtime.toISOString()
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Search memory files
router.get('/search', (req, res) => {
  try {
    const query = req.params.q?.toLowerCase() || req.query.q?.toLowerCase() || ''
    if (!query) return res.json({ results: [] })
    
    const results = []
    
    // Search daily memory files
    if (fs.existsSync(MEMORY_DIR)) {
      const entries = fs.readdirSync(MEMORY_DIR)
      for (const entry of entries) {
        if (entry.endsWith('.md')) {
          const filePath = path.join(MEMORY_DIR, entry)
          const content = fs.readFileSync(filePath, 'utf8')
          
          if (content.toLowerCase().includes(query)) {
            // Find matching lines
            const lines = content.split('\n')
            const matches = lines
              .map((line, idx) => ({ line, idx, match: line.toLowerCase().includes(query) }))
              .filter(x => x.match)
              .slice(0, 5)
            
            if (matches.length > 0) {
              results.push({
                file: entry,
                type: 'daily',
                matches: matches.map(m => ({ line: m.line.trim(), lineNum: m.idx + 1 }))
              })
            }
          }
        }
      }
    }
    
    // Search main MEMORY.md
    if (fs.existsSync(MAIN_MEMORY)) {
      const content = fs.readFileSync(MAIN_MEMORY, 'utf8')
      if (content.toLowerCase().includes(query)) {
        const lines = content.split('\n')
        const matches = lines
          .map((line, idx) => ({ line, idx, match: line.toLowerCase().includes(query) }))
          .filter(x => x.match)
          .slice(0, 5)
        
        if (matches.length > 0) {
          results.push({
            file: 'MEMORY.md',
            type: 'main',
            matches: matches.map(m => ({ line: m.line.trim(), lineNum: m.idx + 1 }))
          })
        }
      }
    }
    
    res.json({ results, query, count: results.length })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router