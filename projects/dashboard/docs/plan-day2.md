# Day 2 Plan — Evolver View

## Goal
Build Evolver monitoring view showing recent runs, changes, and logs

## UI Design
- Card showing last run timestamp and status
- List of recent evolver events (success/failure)
- Quick stats: total runs, success rate
- Link to full log file

## API Endpoint Needed
- GET /api/evolver/status — last run info
- GET /api/evolver/events — recent events

## Files to Create/Modify
1. server/index.js — add evolver routes
2. server/routes/evolver.js — new file
3. client/src/components/EvolverView.jsx — new component
4. client/src/App.jsx — enable evolver tab

## Data Sources
- ~/.openclaw/workspace/memory/evolution/evolution_solidify_state.json
- ~/.openclaw/workspace/skills/capability-evolver/assets/gep/events.jsonl
- ~/.evomap/evolver.log

## Success Criteria
- [ ] Shows last evolver run time
- [ ] Shows success/failure status
- [ ] Lists recent events with timestamps
- [ ] Links to view full logs
