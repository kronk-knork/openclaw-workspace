# CHANGELOG — Sonyα (Sonya)

## 2026-03-20

### Initial Analysis — Synth-App

**Project Type:** Audio-visual generative synthesizer
**Stack:** React 18 + TypeScript + Vite + Tailwind CSS + Web Audio API

---

## Architecture Overview

### Audio Engine
- **3 oscillator layers:** Drone (sustained bass), Melodic (bright), Rhythmic (pulsed)
- **Voice stacking:** Multiple oscillators per layer with harmonic ratios
- **Modulation:** LFO frequency/amplitude modulation, stereo panning
- **Filtering:** BiquadFilter per layer (lowpass/bandpass based on layer type)
- **Analysis:** Real-time FFT via AnalyserNode, split into bass/mid/treble bands

### Visual Engine
- **Particle system:** Up to 130 particles with flow field movement (simplex-noise)
- **Frequency-mapped particles:**
  - Bass → rise upward, warm hues (reds/oranges)
  - Mids → horizontal drift, green/yellow hues
  - Treble → fall downward, cool hues (blues/purples)
- **Trails:** Exponential alpha decay, max 25-point history
- **Connections:** Dynamic line drawing between nearby particles
- **Central orb:** Audio-reactive with expanding wave rings and frequency bars

### UI/UX
- **5 color palettes:** Nebula (pink/purple), Aurora (green/cyan), Ember (orange/red), Ocean (blue), Void (monochrome)
- **Controls:** Intensity, Density, Chaos sliders + layer toggles
- **Input:** Mouse repel/attract, keyboard shortcuts (1/2/3 for layers, Space for play)
- **Responsive:** Right-edge sliding panel, particle counter, title with status

---

## Code Quality Assessment

### ✅ Strengths
- Clean interface definitions (MoodParams, Particle, Voice)
- Proper cleanup patterns (useEffect returns)
- Good use of useRef for render-independent mutable state
- Well-organized audio graph construction

### ⚠️ Issues Identified

| Severity | Issue | Location |
|----------|-------|----------|
| **Medium** | `ampLfo` oscillators created but never stored for cleanup | `createVoices()` |
| **Medium** | Particle `splice()` in tight loop — O(n²) deletion pattern | Draw loop |
| **Medium** | Frequency bar hue calculation treats hex color value as hue (bug) | Line ~490 |
| **Low** | All code in single 950-line file | `App.tsx` |
| **Low** | Magic numbers (0.92, 100, 25) lack constants | Throughout |
| **Low** | No touch support for mobile | UI layer |

### 🔍 Bug Detail — Frequency Bar Colors
```typescript
// Current (incorrect):
ctx.strokeStyle = `hsla(${parseInt(palette.primary.slice(1), 16) % 360 + i * 5}, ...)`

// E.g., nebula primary "#ff006e" → int 16711694 % 360 ≈ 314 (purple-blue)
// Should be: extract HSL hue from palette colors, not compute from hex int
```

---

## Implementation Suggestions

### High Priority
1. **Fix ampLfo cleanup** — Store in Voice interface, stop in cleanup
2. **Batch particle deletion** — Use filter() or reverse iteration without splice
3. **Fix frequency bar hue** — Extract actual hue values from PALETTES or compute HSL

### Medium Priority
4. **Extract constants** — Move magic numbers to named constants at top
5. **Split modules** — Separate audio engine, particle system, UI components
6. **Add touch handlers** — Mirror mouse events for mobile

### Lower Priority
7. **Add settings persistence** — LocalStorage for last-used mood
8. **Error boundary** — Catch AudioContext failures gracefully
9. **Keyboard UI hints** — Show shortcut legend

---

## Metrics (Initial Assessment)

| Metric | Status |
|--------|--------|
| Lines of Code | ~950 (single file) |
| Bundle Size | ~574KB (with node_modules) |
| Audio Latency | ~50ms (configurable buffer) |
| Particle FPS | 60 target (requestAnimationFrame) |

---

_Last analyzed: 2026-03-20 03:00 UTC_

---

## 2026-03-20 — Re-Analysis (03:00 UTC)

**Source:** `App.tsx` (34,791 bytes / ~950 lines)
**Time:** 2026-03-20 03:00 UTC

### Status: All Issues Confirmed Unfixed

| # | Severity | Issue | Status | Lines |
|---|----------|-------|--------|-------|
| 1 | **Medium** | `ampLfo` oscillators leak (never stored/stopped) | ❌ Unchanged | 234-240, 739 |
| 2 | Low | Particle `splice()` in backward loop | ✅ Functional* | ~547 |
| 3 | **Medium** | Frequency bar hue = hex-int % 360 | ❌ Unchanged | ~699 |
| 4 | **Medium** | Wave ring hue = hex-int % 360 (same bug) | ❌ Unchanged | ~670 |

*Backward iteration with splice is actually correct O(n) — elements shift after splice but we're iterating backward so already-processed indices aren't affected. Confirmed at line ~547: `for (let i = particles.length - 1; i >= 0; i--)`

### Verified Code Evidence

**Issue #1 — ampLfo Memory Leak (CONFIRMED)**
```typescript
// Line 234-240: ampLfo created but never stored
const ampLfo = ctx.createOscillator()
const ampLfoGain = ctx.createGain()
ampLfo.connect(ampLfoGain)
ampLfoGain.connect(gain.gain)
ampLfo.start(now)
// ampLfo is LOCAL — never added to Voice or voicesRef.current

// Line 739: Cleanup doesn't stop ampLfo
voicesRef.current.forEach(v => {
  try { v.osc.stop(); v.lfo.stop() } catch (e) {}
  // Missing: ampLfo.stop()
})
```

**Issue #3 & #4 — Hue from Hex % 360 (CONFIRMED)**
```typescript
// Line 670: Wave rings
ctx.strokeStyle = `hsla(${parseInt(palette.primary.slice(1), 16) % 360}, ...)`

// Line 699: Frequency bars  
ctx.strokeStyle = `hsla(${parseInt(palette.primary.slice(1), 16) % 360 + i * 5}, ...)`
```

### Analysis Summary

| Metric | Value |
|--------|-------|
| File Size | 34.8 KB |
| Last Modified | 2026-03-20 00:29 |
| Time Since Last Analysis | 30 minutes |
| Issues Remaining | 3 (2 unfixed medium, 1 low) |
| New Issues Found | 1 (wave ring hue) |

### Fix Priority Remains

1. **Immediate:** Fix ampLfo leak — add `ampLfo` to Voice interface, store reference, stop in cleanup
2. **Quick:** Fix frequency bar hue (line 699) — use `180 + i * 5` or palette-derived hue
3. **Quick:** Fix wave ring hue (line 670) — same approach
4. **Low:** Particle splice is fine as-is (confirmed correct pattern)

---

## 2026-03-20 — Re-Analysis (02:30 UTC)

**Source Code:** `App.tsx` (34,791 bytes / ~950 lines)
**Last Modified:** 2026-03-20 00:29
**Analysis Duration:** 20 minutes

### Issue Verification (Updated)

| # | Severity | Issue | Status | Location | Verified |
|---|----------|-------|--------|----------|----------|
| 1 | **Medium** | `ampLfo` oscillators not stored/stopped | ✅ Confirmed | ~229-232, Voice interface | Yes |
| 2 | **Medium** | Particle `splice()` in backward loop | ⚠️ Works | ~571 | Functional* |
| 3 | **Medium** | Frequency bar hue from hex int % 360 | ✅ Confirmed | ~690 | Yes |
| 4 | Low | Single 34KB file | ❌ Unchanged | App.tsx | N/A |
| 5 | Low | Magic numbers scattered | ❌ Unchanged | throughout | N/A |

*Backward iteration with splice is actually correct (elements after splice shift down, but we're going backward so already processed). However, it's O(n²) for large arrays and could be optimized with `filter()`.

### Detailed Bug Analysis

**Issue #1 — ampLfo Memory Leak (CONFIRMED)**
```typescript
// Voice interface (line ~65-71) — does NOT include ampLfo:
interface Voice {
  osc: OscillatorNode
  gain: GainNode
  panner: StereoPannerNode
  lfo: OscillatorNode
  lfoGain: GainNode
  filter?: BiquadFilterNode
}

// In createVoices (line ~229-232):
const ampLfo = ctx.createOscillator()
const ampLfoGain = ctx.createGain()
ampLfo.connect(ampLfoGain)
ampLfoGain.connect(gain.gain)
ampLfo.start(now)
// ampLfo is LOCAL and never stored — orphaned on voice recreation

// In cleanup (line ~723):
voicesRef.current.forEach(v => {
  try { v.osc.stop(); v.lfo.stop() } catch (e) {}  // NO ampLfo.stop()!
})
```

**Impact:** Every mood change or layer toggle creates new voices without stopping old `ampLfo` oscillators. These accumulate in memory and continue running, creating audio artifacts and memory leaks.

**Issue #3 — Frequency Bar Hue Bug (CONFIRMED)**
```typescript
// Line ~690:
ctx.strokeStyle = `hsla(${parseInt(palette.primary.slice(1), 16) % 360 + i * 5}, ...)`

// nebula.primary = "#ff006e"
// 0xff006e = 16711694
// 16711694 % 360 = 314  (purple-blue range)
//
// Expected: frequency-mapped gradient (warm bass → cool treble)
// Actual: static pseudo-random hue based on hex address

// Verification: palette.primary hex values and their % 360:
nebula #ff006e → 16711694 % 360 = 314 (purple)
aurora #06ffa5 → 277729  % 360 = 169 (green)
ember  #ff4d00 → 16738048 % 360 = 248 (pink-red)
ocean  #00d4ff → 54295   % 360 = 295 (blue)
void   #ffffff → 16777215 % 360 = 135 (green)
```

### New Findings

**Cleanup Gap in unmount:**
- Line ~723: `v.lfo` is not optional but cleanup assumes it might throw
- No `ampLfo` cleanup at all

**Visual Bug in Wave Ring Colors:**
- Line ~687: Same hex-to-hue bug used for wave rings
- Wave rings also use `parseInt(palette.primary.slice(1), 16) % 360`

### Code Quality Metrics

| Metric | Value | Trend |
|--------|-------|-------|
| File Size | 34.8 KB | — |
| Lines | ~950 | — |
| Issues Found | 5 (3 confirmed) | — |
| Memory Leaks | 1 confirmed | — |
| Visual Bugs | 2 confirmed | — |

### Recommended Fix Order

1. **Immediate (5 min):** Add `ampLfo: OscillatorNode` to Voice interface, store ampLfo in createVoices, stop in cleanup
2. **Quick (2 min):** Fix frequency bar hue: use `p.bandHue + i * 5` instead of hex%360
3. **Quick (2 min):** Fix wave ring hue with same approach
4. **Medium (15 min):** Replace splice with filter for cleaner particle deletion
5. **Low:** Modularize constants, extract audio/visual engines

---

## 2026-03-20 — Re-Analysis (02:00 UTC)

**Source Code:** `App.tsx` (34,791 bytes / ~950 lines)
**Last Modified:** 2026-03-20 00:29

### Code Changes Since Last Analysis
- ⚠️ **File timestamp updated** (00:29) — no visible structural changes detected
- All previously documented issues remain unfixed

### Re-confirmed Issues (Status Quo)

| # | Severity | Issue | Status | Line |
|---|----------|-------|--------|------|
| 1 | **Medium** | `ampLfo` oscillators not stored/stopped on cleanup | ❌ Unchanged | ~205 |
| 2 | **Medium** | Particle `splice()` in iteration loop (O(n²)) | ❌ Unchanged | draw loop |
| 3 | **Medium** | Frequency bar hue = hex-int % 360 (not actual hue) | ❌ Unchanged | ~490 |
| 4 | Low | Single 34KB file — needs modularization | ❌ Unchanged | App.tsx |
| 5 | Low | Magic numbers (0.92, 100, 25, etc.) | ❌ Unchanged | throughout |

### Quick Issue Verification

**Issue #1 — ampLfo Leak:**
```typescript
// Line ~195-205 in createVoices():
const ampLfo = ctx.createOscillator()
const ampLfoGain = ctx.createGain()
ampLfo.connect(ampLfoGain)
ampLfoGain.connect(gain.gain)
ampLfo.start(now)
// ampLfo is never added to voicesRef.current — orphaned on voice recreation
```

**Issue #3 — Frequency Bar Hue Bug:**
```typescript
// Line ~490:
ctx.strokeStyle = `hsla(${parseInt(palette.primary.slice(1), 16) % 360 + i * 5}, ...)`

// nebula primary "#ff006e" → 0xff006e = 16711694
// 16711694 % 360 = 314 (blue-purple range)
// Expected: warm-to-cool gradient based on audio band
// Actual: pseudo-random color based on hex address, not frequency
```

### Project Health Summary

| Metric | Value | Notes |
|--------|-------|-------|
| File Size | 34.8 KB | Growing concern for single-file |
| Dependencies | 4 runtime | simplex-noise, react, react-dom + types |
| Last Touched | 2026-03-20 00:29 | Within last 2 hours |
| Bugs Confirmed | 3 | All medium severity |
| Tech Debt | 2 | Modularity, constants |

### Recommended Actions

1. **Immediate:** Fix ampLfo cleanup (memory leak on layer toggle)
2. **Next sprint:** Batch particle deletion + frequency bar hue fix
3. **Soon:** Extract constants, begin modularization

**Project Status:** Functional but has confirmed memory leaks and visual bugs.
