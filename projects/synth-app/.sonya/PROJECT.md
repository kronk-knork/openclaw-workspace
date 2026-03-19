# Sonya - Project Source of Truth

Last updated: 2026-03-19

## Overview
- **Project:** Sonya (synth-app)
- **Path:** `/home/kronk/.openclaw/workspace/projects/synth-app`
- **Type:** Interactive music visualizer with Web Audio API
- **Branch:** drone-generator
- **Backup branch:** sonya-backup-20260319

## Current Features

### Audio System
- Web Audio API with oscillators
- Three sound layers (drone, melodic, rhythmic)
- Individually toggleable layers
- Filter effects with LFOs
- Multiple waveforms (sine, square, sawtooth, triangle)

### Visual System
- Full-screen particle system
- Mouse interaction (repel/attract particles)
- Pulsating orbs with glow layers
- Right-edge minimal controls with hover-expand

### Controls
- Hover-expand toolbar on right edge
- Improved sliders with glow
- Play button visible only when paused

## Technical Stack
- React 18 + Vite + TypeScript
- Tailwind CSS
- Web Audio API
- Canvas for particle rendering

## Evolution Cycles

### Overnight Schedule (UTC)
Every 45 minutes from 00:00-09:00 UTC (01:00-10:00 UTC+1):

| Phase | Minute | Duration |
|-------|--------|----------|
| Analyze + Review + Summarize | :00 | 30 min |
| Brainstorm | :15 | 10 min |
| Plan | :30 | 10 min |
| Implement | :45 | 45 min |

## Dream Big Areas
- Particle trails/motion blur
- Frequency-based color shifting
- Background noise texture
- Keyboard shortcuts for layers
- Preset save/load system
- Visual shaders
- Audio synthesis variations
- Performance optimizations

## Recent Commits
See `git log` for full history. Last 5:
- aa11b6c - Convert to stacked layers
- 544f433 - Remove pause button, improve sliders
- 3974266 - Reduce particle attraction strength
- f26b280 - Simplify audio for reliability
- 7685adc - Fix audio playback

## Build Info
- Build: Successful (155KB JS, 12KB CSS)
- Dev server: localhost:5173
