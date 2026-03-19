# Dashboard - Changelog

All notable changes to the project are documented here.

## [Unreleased]

### Added
- `.sonya/` directory as project source of truth
- `PROJECT.md` - Project overview and documentation
- `PROGRESS.md` - Active development tracking

## [2026-03-19] - Timeline View

### Added
- `TimelineView` component with unified activity feed
- `/api/timeline` backend route aggregating:
  - Evolver events from `events.jsonl`
  - Memory file modifications
  - Git commits from last 7 days
  - System events from evolver log
- Filter buttons by event type
- Stats summary (count by type)
- Day grouping with Today/Yesterday labels
- Sticky header for date groups

## [2026-03-18] - System Health + Memory View

### Added
- `SystemView` component with health metrics
- Disk usage indicator with progress bar
- Memory usage indicator
- Uptime display
- Cron job status
- Git status panel with file changes
- Quick action buttons (run evolver, refresh)
- `MemoryView` component with file browser
- Search functionality across memory files
- File type indicators (main vs daily)

### Added
- `EvolverView` component
- Last run timestamp display
- Gene usage tracking
- Signal count display
- Recent events list with success/failure indicators
- Log preview (last 50 lines)

## [2026-03-16] - Initial Foundation

### Added
- React + Vite + Tailwind CSS setup
- Sidebar navigation
- `ProjectsView` component
- Project listing with status badges
- Basic layout structure
- API server with Express
- Routes for projects, evolver, memory, system

### Changed
- Default theme: dark slate
