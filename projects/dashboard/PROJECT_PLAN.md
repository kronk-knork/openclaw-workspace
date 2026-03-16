# OpenClaw Dashboard - Project Plan

## Vision
A clean, modern React-based dashboard for monitoring OpenClaw workspace activity, projects, and system health.

## Tech Stack
- **Frontend:** React 18 + Vite + Tailwind CSS
- **Backend:** Node.js + Express (lightweight API)
- **Data:** Local file system reads (memory/, projects/, logs)

## Features (MVP)

### Phase 1: Foundation
- [ ] React app setup with Vite
- [ ] Basic layout (sidebar + main content)
- [ ] Dark/light theme toggle
- [ ] Responsive design

### Phase 2: Projects View
- [ ] List all projects from ~/projects/
- [ ] Show PROJECT_PLAN.md summaries
- [ ] Status badges (Planning/In Progress/Review)
- [ ] Quick links to project files

### Phase 3: Evolver View
- [ ] Last run timestamp
- [ ] Recent changes log
- [ ] Success/failure indicators
- [ ] Link to full logs

### Phase 4: Memory View
- [ ] Recent memory entries
- [ ] Daily note browser
- [ ] Search functionality

### Phase 5: System Health
- [ ] Disk space indicator
- [ ] Cron job status
- [ ] Git status of workspace
- [ ] Quick action buttons

## Design Principles
- Clean, minimal UI
- Fast load times
- No external dependencies (runs locally)
- Mobile-friendly

## Daily Cycle
- **9 AM Plan:** Research and design next feature
- **1 PM Execute:** Build the planned feature
- **7 PM Review:** Test, document, refine
