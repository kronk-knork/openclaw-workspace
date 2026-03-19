# Sonya - Changelog

All notable changes to the project are documented here.

## [Unreleased]

### Added
- `.sonya/` directory as project source of truth
- `PROJECT.md` - Project overview and documentation
- `PROGRESS.md` - Active development tracking

## [2026-03-19] - Stacked Layers Evolution

### Added
- Three individually toggleable audio layers (drone, melodic, rhythmic)
- Stacked layer architecture for modular sound control
- Right-edge minimal controls with hover-expand behavior
- Improved slider styling with glow effects
- Mouse interaction for particle system (repel/attract)

### Changed
- Reduced particle attraction strength for better UX
- Simplified audio architecture for reliability
- Background animation speed reduced for performance
- Audio state management improvements

### Fixed
- Audio playback issues
- Canvas coordinate tracking for mouse interaction
- Background reset on user interaction
- Edge-only toolbar expand behavior

## [2026-03-18] - Visual Polish

### Added
- Pulsating orbs with glow layers
- More dynamic audio with filter effects
- Varied waveforms and amplitude LFOs
- Musical note sequences

### Changed
- Converted to stacked layer architecture
- Removed pause button (play-only interface)

## [2026-03-17] - Initial Setup

### Added
- Basic synth-app project structure
- React + Vite + TypeScript setup
- Tailwind CSS configuration
- Web Audio API integration
- Basic particle visualizer
- Control toolbar on right edge
