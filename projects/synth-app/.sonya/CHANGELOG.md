# Sonya - Changelog

All notable changes to the project are documented here.

## [Unreleased]

### Added
- `.sonya/` directory as project source of truth
- `PROJECT.md` - Project overview and documentation
- `PROGRESS.md` - Active development tracking

## [Analysis 2026-03-19] - Code Review Findings

### Audio System ✅
- Three-layer architecture: drone, melodic, rhythmic (each toggleable)
- Web Audio API with oscillators, filters, LFOs, stereo panning
- AnalyserNode for frequency data (fftSize: 512)
- Real-time modulation via mouse drag (pitch, pan)
- Proper attack/sustain envelopes per layer
- Layer-specific filter types (lowpass/bandpass) and frequencies

### Visual System ✅
- Full-screen canvas particle system with connections
- 5 color palettes: nebula, aurora, ember, ocean, void
- Pulsating background orbs with radial gradients
- Center audio-reactive orb with expanding ring waves
- 32 frequency bars around center orb
- Particle spawning driven by audio energy (bass/treble split)
- Mouse interaction: repel (default) / attract (while dragging)

### Controls ✅
- Hover-expand toolbar on right edge (40px trigger zone)
- 3 sliders: Intensity, Density, Chaos
- Palette selector buttons
- Layer toggle buttons with visual state indicators
- Center play button (only visible when paused)

### Keyboard Shortcuts ✅ (already implemented!)
- `Space` - Play/pause toggle
- `1` - Toggle drone layer
- `2` - Toggle melodic layer
- `3` - Toggle rhythmic layer

### Code Quality
- Clean TypeScript interfaces (MoodParams, Particle, Voice)
- Proper cleanup in useEffects (audio nodes, event listeners)
- useCallback for expensive operations (initAudio, togglePlay)
- useRef for mutable state (particles, voices, time, mouse)
- Responsive resize handling

### Missing / In Progress
- [ ] Particle trails/motion blur (not implemented)
- [ ] Frequency-based color shifting (basic hue variation exists, not full spectrum)
- [ ] Preset save/load system
- [ ] Visual shaders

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
