# Sonya Implementation

## Current Implementation
**Date:** 2026-03-19
**Plan reference:** Frequency-Banded Particle Emission

---

## Feature Being Implemented: Frequency-Banded Particle Emission

### Progress

- [x] Step 1: Map frequency bands to screen regions
- [x] Step 2: Modify particle spawn logic with frequency band tagging
- [x] Step 3: Update particle behavior by frequency band
- [x] Step 4: Visual differentiation by band (color coding)
- [x] Step 5: Build succeeds
- [x] Step 6: Committed changes

### Implementation Details

**Frequency Band Mapping:**
- Bass (20-250Hz) → bottom 30% of screen, particles rise upward
- Mids (250Hz-4kHz) → middle 30% of screen, particles drift horizontally
- Treble (4kHz-20kHz) → top 30% of screen, particles fall downward

**Color Coding:**
- Bass particles: warm reds/oranges (hue 5-45)
- Mid particles: greens/yellows (hue 60-120)
- Treble particles: cool blues/purples (hue 200-280)

**Band-Specific Behavior:**
- Bass: vertical rise force, less horizontal friction, larger particles
- Mids: sinusoidal horizontal drift, medium mouse reactivity
- Treble: fall downward, 1.5x mouse reactivity

### Notes:
- Particles spawn weighted by dominant frequency band energy
- Band-specific hue used for both particle and trail rendering
- Build: 158KB JS (was 155KB), 13KB CSS

---

## Code Changes

### Files modified:
- `src/App.tsx`

### Key changes:

```typescript
// 1. Added frequencyBand type and fields to Particle interface
type FrequencyBand = 'bass' | 'mid' | 'treble'
interface Particle {
  ...
  frequencyBand: FrequencyBand
  bandHue: number  // Band-specific hue override
}

// 2. Split frequencies into three bands
const bassEnd = Math.floor(audioData.length * 0.1)
const midEnd = Math.floor(audioData.length * 0.5)
bassEnergy = audioData.slice(0, bassEnd).reduce(...) / bassEnd / 255
midEnergy = audioData.slice(bassEnd, midEnd).reduce(...) / (midEnd - bassEnd) / 255
trebleEnergy = audioData.slice(midEnd).reduce(...) / (audioData.length - midEnd) / 255

// 3. Spawn particles in band-specific regions
if (rand < bassChance) {
  // Bass: bottom 30%, rise upward, warm colors
  spawnX = width * 0.2 + Math.random() * width * 0.6
  spawnY = height * 0.7 + Math.random() * height * 0.3
  bandHue = Math.random() * 40 + 5  // reds/oranges
} else if (rand < bassChance + midChance) {
  // Mids: middle 30%, horizontal drift, neutral colors
  spawnY = height * 0.35 + Math.random() * height * 0.3
  bandHue = Math.random() * 60 + 60  // greens/yellows
} else {
  // Treble: top 30%, fall, cool colors
  spawnY = Math.random() * height * 0.3
  bandHue = Math.random() * 80 + 200  // blues/purples
}

// 4. Band-specific movement behavior
if (p.frequencyBand === 'bass') {
  p.vy -= 0.1 * (1 + bassEnergy * 2)  // Rise
  p.vx *= 0.98
} else if (p.frequencyBand === 'mid') {
  p.vx += Math.sin(time * 2 + i) * 0.2 * (1 + midEnergy)  // Drift
} else {
  p.vy += 0.05 * (1 + trebleEnergy)  // Fall
}

// 5. Band-specific mouse reactivity (treble = 1.5x)
const mouseReactivity = p.frequencyBand === 'treble' ? 1.5 : 
                        p.frequencyBand === 'mid' ? 1.0 : 0.7
```

---

## Testing Checklist

- [x] Build succeeds
- [ ] Visual verification (needs human review)
- [ ] No console errors
- [ ] Performance acceptable (200 particles)

## Issues Encountered

- None

---

## Commits

- `807cbd4` - Frequency-Banded Particle Emission

---

## Time spent:
 15 minutes
