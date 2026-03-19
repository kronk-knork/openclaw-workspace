# Dashboard - Project Source of Truth

Last updated: 2026-03-19

## Overview
- **Project:** OpenClaw Dashboard
- **Path:** `/home/kronk/.openclaw/workspace/projects/dashboard`
- **Type:** React-based monitoring dashboard for OpenClaw workspace
- **Branch:** drone-generator

## Tech Stack
- **Frontend:** React 18 + Vite + Tailwind CSS
- **Backend:** Node.js + Express (API on port 3001)
- **Client Dev:** Vite dev server (port 3000)

## Features

### Phase 1: Foundation ✅
- [x] React app setup with Vite
- [x] Basic layout (sidebar + main content)
- [x] Dark/light theme toggle (dark default)
- [x] Responsive design

### Phase 2: Projects View ✅
- [x] List all projects from workspace
- [x] Show PROJECT_PLAN.md summaries
- [x] Status badges (Planning/In Progress/Review)
- [x] Quick links to project files

### Phase 3: Evolver View ✅
- [x] Last run timestamp
- [x] Recent changes log
- [x] Success/failure indicators
- [x] Link to full logs

### Phase 4: Memory View ✅
- [x] Recent memory entries
- [x] Daily note browser
- [x] Search functionality

### Phase 5: System Health ✅
- [x] Disk space indicator
- [x] Cron job status
- [x] Git status of workspace
- [x] Quick action buttons

### Phase 6: Timeline View ✅
- [x] Unified activity feed
- [x] Filter by event type (evolver, memory, git, system)
- [x] Stats summary
- [x] Day grouping with Today/Yesterday labels

## Architecture

### Backend Routes
- `/api/projects` - List projects
- `/api/evolver/*` - Evolver status, events, logs
- `/api/memory/*` - Memory file browser and search
- `/api/system/*` - Health, cron, git status
- `/api/timeline` - Unified activity timeline

### Frontend Views
- `ProjectsView` - Project browser
- `EvolverView` - Evolver monitoring
- `MemoryView` - Memory file browser
- `SystemView` - System health metrics
- `TimelineView` - Activity timeline

## Evolution Cycles

### Schedule (UTC)
Every hour from 10:00-18:00 UTC (12:00-20:00 UTC+1):

| Phase | Minute | Duration |
|-------|--------|----------|
| Analyze + Review + Summarize | :00 | 30 min |
| Brainstorm | :15 | 10 min |
| Plan | :30 | 10 min |
| Implement | :45 | 45 min |

## Quick Start

```bash
# Start API server
cd server && npm start

# Start React dev server (another terminal)
cd client && npm run dev
```

## Dream Big Areas
- WebSocket real-time updates
- Dark/light theme toggle
- Mobile responsive design
- Export data to JSON/CSV
- Customizable dashboard widgets
- Historical data graphs
- Multi-workspace support
