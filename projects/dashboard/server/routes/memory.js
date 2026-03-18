const express = require('express')
const fs = require('fs')
const path = require('path')
const router = express.Router()

const MEMORY_DIR = path.join(process.env.HOME, '.openclaw/workspace/memory')
const MAIN_MEMORY = path.join(process.env.HOME, '.openclaw/workspace/MEMORY.md')

// List memory files recursively
router.get('/files', (req, res) => {
  try {
    const files = []
    
    // Helper to scan directories recursively
    function scanDir(dir, prefix = '') {
      if (!fs.existsSync(dir)) return
      
      const entries = fs.readdirSync(dir, { withFileTypes: true })
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name)
        const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name
        
        if (entry.isDirectory()) {
          scanDir(fullPath, relativePath)
        } else if (entry.name.endsWith('.md') || entry.name.endsWith('.json') || entry.name.endsWith('.jsonl')) {
          const stats = fs.statSync(fullPath)
          files.push({
            name: relativePath,
            path: fullPath,
            type: entry.name.endsWith('.md') ? 'daily' : 'data',
            date: entry.name.replace('.md', ''),
            size: stats.size,
            modified: stats.mtime.toISOString()
          })
        }
      }
    }
    
    scanDir(MEMORY_DIR)
    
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
router.get('/file/*', (req, res) => {
  try {
    const fileName = req.params[0]
    let filePath
    
    if (fileName === 'MEMORY.md') {
      filePath = MAIN_MEMORY
    } else {
      // Security: ensure path stays within MEMORY_DIR
      filePath = path.join(MEMORY_DIR, fileName)
      const resolvedPath = path.resolve(filePath)
      const resolvedMemoryDir = path.resolve(MEMORY_DIR)
      if (!resolvedPath.startsWith(resolvedMemoryDir)) {
        return res.status(403).json({ error: 'Access denied' })
      }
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
    const query = req.query.q?.toLowerCase() || ''
    if (!query) return res.json({ results: [] })
    
    const results = []
    const MAX_RESULTS = 20
    
    // Helper to search files recursively
    function searchDir(dir, prefix = '') {
      if (!fs.existsSync(dir)) return
      
      const entries = fs.readdirSync(dir, { withFileTypes: true })
      for (const entry of entries) {
        if (results.length >= MAX_RESULTS) return
        
        const fullPath = path.join(dir, entry.name)
        const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name
        
        if (entry.isDirectory()) {
          searchDir(fullPath, relativePath)
        } else if (entry.name.endsWith('.md')) {
          try {
            const content = fs.readFileSync(fullPath, 'utf8')
            
            if (content.toLowerCase().includes(query)) {
              const lines = content.split('\n')
              const matches = lines
                .map((line, idx) => ({ line, idx, match: line.toLowerCase().includes(query) }))
                .filter(x => x.match)
                .slice(0, 5)
              
              if (matches.length > 0) {
                results.push({
                  file: relativePath,
                  type: 'daily',
                  matches: matches.map(m => ({ line: m.line.trim(), lineNum: m.idx + 1 }))
                })
              }
            }
          } catch (err) {
            // Skip files that can't be read
          }
        }
      }
    }
    
    searchDir(MEMORY_DIR)
    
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