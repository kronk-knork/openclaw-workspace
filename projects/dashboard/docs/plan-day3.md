# Day 3 Plan — Memory View

## Goal
Build Memory browser showing daily notes and search capability

## UI Design
- List of memory files (daily + main MEMORY.md)
- File browser with preview
- Search functionality
- Show file metadata (size, modified date)

## API Endpoints Needed
- GET /api/memory/files — list all memory files
- GET /api/memory/file/:name — get file content
- GET /api/memory/search?q=query — search memory

## Files to Create/Modify
1. server/index.js — add memory routes
2. server/routes/memory.js — new file
3. client/src/components/MemoryView.jsx — new component
4. client/src/App.jsx — enable memory tab

## Data Sources
- ~/.openclaw/workspace/memory/*.md
- ~/.openclaw/workspace/MEMORY.md

## Success Criteria
- [ ] Lists memory files with dates
- [ ] Shows file content when selected
- [ ] Search works across all memory files
- [ ] Shows file metadata
