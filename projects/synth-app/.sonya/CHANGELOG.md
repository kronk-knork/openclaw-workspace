# Sonya - Changelog

All notable changes to the project are documented here.

## [Analysis 2026-03-19 23:00] - Overnight Review #1

### Code Analysis Summary

**Architecture:** React 18 + Vite + TypeScript + Canvas 2D + Web Audio API

**Audio System (Solid)**
- 3-layer architecture with independent toggles
- Each layer has: oscillators, filters, LFOs, stereo panning, amplitude envelopes
- Real-time frequency analysis (fftSize: 512)
- Mouse drag modulates pitch (dy) and pan (dx)
- Proper AudioContext cleanup on unmount

**Particle System (Issues Found)**
- Particle interface has `history: {x,y}[]` for trails
- Trail rendering code exists but **broken**:
  - Uses `globalCompositeOperation = 'lighter'` which doesn't work correctly with semi-transparent fills
  - Trail alpha calculation results in near-invisible trails
  - Trail drawing loop has incorrect size calculations
- Frequency-band spawning: bass (bottom/rise), mid (middle/drift), treble (top/fall) - **works correctly**
- Mouse interaction: repel (default), attract (while dragging) - **works correctly**

**UI/Controls (Solid)**
- Hover-expand toolbar with 40px trigger zone
- 5 color palettes with proper CSS variable mapping
- 3 sliders with glow styling
- Play button visible only when paused
- Keyboard shortcuts: Space (play), 1/2/3 (layers)

**Bug: createVoices re-creation race condition**
- 150ms timeout on mood change triggers voice recreation
- No cancellation of previous timeout = potential double-create
- Could cause audio glitches when sliders moved rapidly

**Missing Features (from Dream Big)**
- [ ] Particle trails/motion blur - code exists but BROKEN
- [ ] Motion blur post-processing - NOT implemented
- [ ] Frequency-based color shifting - basic hue offset only
- [ ] Preset save/load - NOT implemented
- [ ] Visual shaders - Canvas 2D only (no WebGL)
- [ ] Background noise texture - NOT implemented

### Priority Fixes

1. **Fix particle trail rendering** - current code draws trails but they're nearly invisible
2. **Add motion blur** - could use multiple canvas passes or trail effect fix
3. **Debounce createVoices** - cancel previous timeout before creating new one

## [Analysis 2026-03-19 22:00] - Evening Review

### New Findings
- **Particle history tracking** - Code has `history` array in Particle interface but trails not rendered (BUG: history drawn but trail rendering has rendering issues)
- **Audio analyzer integration** - Bass/treble split working for particle size boost (`sizeBoost = bassEnergy * 15`)
- **Frequency bars** - 32 bars around center orb, fully audio-reactive
- **Drag modulation** - Pitch shift via `dy * mood.chaos`, stereo pan via `dx * mood.density` working correctly

### Code Quality Notes
- TypeScript interfaces well-defined (MoodParams, Particle, Voice)
- Proper audio node cleanup on unmount
- Animation frame properly cancelled on cleanup
- Mouse event listeners properly removed
- **Issue:** No debounce on `createVoices` when mood changes rapidly (150ms timeout but no cleanup of previous timeout)

### Visual Gaps Confirmed
- [ ] Particle trails - history array exists but trail rendering has composite operation issues
- [ ] Motion blur - NOT implemented (no post-processing)
- [ ] Frequency-based color shifting - basic hue offset exists (`Math.random() * 60`) but not full spectrum analysis
- [ ] Preset save/load - NOT implemented
- [ ] Visual shaders - NOT implemented (Canvas 2D only, no WebGL)

### Audio Gaps Confirmed
- No audio recording/export capability
- No MIDI input support
- No audio file playback
- Single AudioContext creation (no reinit on errors)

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
