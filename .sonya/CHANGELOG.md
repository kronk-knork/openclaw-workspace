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

_Last analyzed: 2026-03-20 01:30 UTC_

---

## 2026-03-20 — Re-Analysis (01:30 UTC)

**No source code changes detected since 01:00 analysis.**

All previously identified issues remain current:
- `ampLfo` cleanup leak (line ~205)
- O(n²) particle splice pattern (draw loop)
- Frequency bar hue calculation bug (~line 490)
- Single-file architecture (950 lines)
- Magic numbers throughout

**Project Status:** Stable, functional — pending bug fixes
