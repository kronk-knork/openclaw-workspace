# Sonya - Changelog

All notable changes to the project are documented here.

## [Analysis 2026-03-20 00:06] - Late Night Review #5

### Codebase Status
- **Main file:** App.tsx (34KB, ~900 lines)
- **Tech stack:** React 18 + Vite + TypeScript + Canvas 2D + simplex-noise
- **Branch:** drone-generator
- **Build:** Working (155KB JS)
- **Last Analysis:** 2026-03-20 00:04 (2 min ago)

### Audio System Analysis

**Architecture:** 3-layer Web Audio with stacked architecture
- Drone: Low freq (55-110Hz), sine/triangle/sawtooth, lowpass filter
- Melodic: Mid freq (98-261Hz), sine/triangle, bandpass filter
- Rhythmic: Bass notes (55-82Hz), sawtooth/square, lowpass filter

**Real-time Modulation:**
- Drag X → stereo pan (`dx * mood.density`)
- Drag Y → pitch shift (`1 + dy * mood.chaos`)
- 100ms smoothing via `setTargetAtTime`

**Known Issues:**
1. **createVoices race condition** - 150ms timeout not cancelled on rapid mood changes
2. **No voice re-creation cancellation** - multiple voices can layer on rapid slider changes

### Particle System Analysis

**Flow Field (NEW - working):**
- Uses `simplex-noise` library for organic movement
- Scale: 0.003, TimeScale: 0.0001
- Audio energy modulates flow influence (0.3-1.0 range)
- Velocity blend: 0.92 (strong inertia)

**Frequency-Band Behavior (STABLE):**
- Bass: Bottom 30%, rise upward, warm hues (5-45°), bassEnergy boost
- Mid: Middle 30%, horizontal drift, greens (60-120°), sine/cosine oscillation
- Treble: Top 30%, fall downward, cool blues (200-280°), 1.5x mouse reactivity

**Trail System (BROKEN):**
```javascript
// Current alpha calculation:
trailAlpha = (h / p.history.length) * 0.4 * p.life
// Problem: With lighter composite on dark bg, max alpha ~0.1 is nearly invisible
```
- History length: 10 positions
- Uses `globalCompositeOperation = 'lighter'`
- **Needs:** Higher alpha multiplier OR different blend mode

### Visual Gaps (Confirmed)

| Feature | Status | Notes |
|---------|--------|-------|
| Particle trails | Buggy | Code exists, alpha too low |
| Motion blur | Missing | No post-processing |
| Freq color shifting | Basic | Band hues work, not full spectrum |
| Preset save/load | Missing | No localStorage |
| Visual shaders | Missing | Canvas 2D only |

### Keyboard Shortcuts (Confirmed Working)
- `Space` - Play/pause
- `1/2/3` - Toggle drone/melodic/rhythmic layers

---

## [Analysis 2026-03-20 00:00] - Late Night Review #3

### New Findings Since Previous Analysis

**Flow Field Implementation (NEW)**
- Added simplex-noise flow field (`flowFieldRef.current`)
- Scale: 0.003 (creates larger flowing structures)
- Time scale: 0.0001 (slow evolution)
- Audio energy modulates flow influence (0.3 baseline + 0.7 from audio)
- Particles have inertia when following flow (0.92 velocity blend)
- Replaces pure random walk with organic movement patterns

**Frequency Band Behavior (STABLE)**
- Bass: Rise upward from bottom 30%, warm hues (5-45°), size boost from bass energy
- Mid: Horizontal drift in middle region, greens/yellows (60-120°), sine/cosine oscillation
- Treble: Fall downward from top 30%, cool blues/purples (200-280°), high mouse reactivity

**Trail Rendering (STILL BROKEN)**
- History stored correctly (max 10 positions)
- Trail drawing uses `globalCompositeOperation = 'lighter'`
- Problem: Trail alpha = `(h / history.length) * 0.4 * p.life` 
- At h=5, length=10, life=0.5: alpha = 0.5 * 0.4 * 0.5 = 0.1
- With `lighter` composite on dark background = nearly invisible trails
- **Fix needed:** Increase alpha multiplier or use additive blending differently

**Drag Modulation Improvements**
- Real-time pitch modulation: `pitchMult = 1 + dy * mood.chaos`
- Stereo pan follows mouse X: `pan.value = dx * mood.density`
- 100ms smoothing via `setTargetAtTime`
- Visual indicator: dashed line + intensity ring

**Code Quality Notes**
- `useCallback` used for `initAudio` and `togglePlay` ✓
- Proper cleanup in effects ✓
- `useRef` for mutable state (particles, voices, time, mouse) ✓
- No debounce on `createVoices` - 150ms timeout without cancellation (potential race)

### Outstanding Issues
1. **Particle trails nearly invisible** - alpha calculation too low with `lighter` blend
2. **No motion blur post-processing** - could fix trails instead
3. **createVoices race condition** - timeout not cancelled on rapid changes

### Visual Gaps
- [ ] Particle trails - code exists, nearly invisible (BUG)
- [ ] Motion blur - NOT implemented
- [ ] Frequency color shifting - basic bandHue exists but limited
- [ ] Preset save/load - NOT implemented
- [ ] Visual shaders - Canvas 2D only

### Audio Gaps
- No recording/export
- No MIDI input
- No audio file playback

---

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

## [Analysis 2026-03-20 00:06] - Late Night Review #5

### Summary
No changes to source code since last analysis (2 min ago). Same issues persist.

### Confirmed Stable
- Flow field particle movement via simplex-noise
- Frequency-band particle spawning (bass/mid/treble)
- Mouse drag modulation (pitch + pan)
- 5 color palettes
- 3-layer audio system (drone/melodic/rhythmic)
- Keyboard shortcuts (Space, 1, 2, 3)

### Confirmed Broken
1. **Particle trails** - alpha too low (max ~0.1 with 'lighter' blend)
2. **createVoices race condition** - 150ms timeout without cancellation

### No Changes Since
- Last analysis: 00:04 UTC
- Last commit: aa11b6c (stacked layers)

### Visual Status
| Feature | Status |
|---------|--------|
| Flow field | ✅ Working |
| Particle trails | ❌ Nearly invisible |
| Motion blur | ❌ Not implemented |
| Freq color shift | ⚠️ Basic (band hues) |
| Preset save/load | ❌ Not implemented |
| Visual shaders | ❌ Canvas 2D only |

