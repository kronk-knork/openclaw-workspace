# Day 3 Plan — System View

## Goal
Build System Health monitoring showing disk, processes, and quick actions

## UI Design
- Cards showing system metrics (disk, memory, uptime)
- Cron job status indicator
- Quick action buttons (restart services, run evolver now)
- Git status of workspace

## API Endpoints Needed
- GET /api/system/health — disk, memory, uptime
- GET /api/system/cron — check if cron jobs are active
- GET /api/system/git — git status of workspace
- POST /api/system/action — run quick actions

## Files to Create/Modify
1. server/index.js — add system routes
2. server/routes/system.js — new file
3. client/src/components/SystemView.jsx — new component
4. client/src/App.jsx — enable system tab

## Data Sources
- df -h (disk usage)
- free -m (memory)
- uptime
- crontab -l
- git status

## Success Criteria
- [ ] Shows disk usage with visual indicator
- [ ] Shows memory usage
- [ ] Shows system uptime
- [ ] Shows cron job status
- [ ] Shows git status
- [ ] Quick action buttons work
