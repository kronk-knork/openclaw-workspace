# Sonya Plan

## Current Cycle
**Date:** 2026-03-19
**Selected from BRAINSTORM.md priority:** #3 — Flow Field Particle Movement (#17)

---

## Selected Feature

### Feature Name: Flow Field Particle Movement

**Priority:** #3 (highest pending priority - major visual upgrade over random walk)

**Problem it solves:** Currently particles use simple random walk movement, which looks chaotic and disconnected. Flow fields replace random walk with noise-driven vector fields that slowly evolve over time, creating organic, flowing particle behavior. Audio can push and distort the flow field, creating a direct connection between sound and particle movement.

**What to implement:**
Replace the particle random walk with simplex noise-driven flow field movement. Particles follow noise vectors that evolve slowly, creating smooth, organic patterns.

### Files to modify:
- `src/App.tsx` - Particle system with flow field movement logic

### Implementation steps:
1. **Add simplex noise dependency or implementation**
   - Use `simplex-noise` npm package (lightweight, well-tested)
   - Initialize with seed for reproducible flows
   - Creates 2D noise field: noise(x, y) returns angle

2. **Create flow field grid**
   - Divide canvas into grid cells (e.g., 20x20 pixels)
   - Each cell stores a flow angle derived from noise
   - Noise inputs include time component for slow evolution: `noise(x * scale, y * scale, time * timeScale)`
   - Time scale should be slow (e.g., 0.0001) so patterns evolve over seconds

3. **Update particle movement logic**
   - Each particle samples flow angle at its position
   - Move particle in direction of flow angle (not random)
   - Add slight forward momentum (particles don't instantly match flow)
   - Formula: `velocity = velocity * inertia + flowVector * influence`

4. **Connect audio to flow field**
   - Audio energy modulates the "influence" parameter
   - High audio energy → particles follow flow more closely
   - Low audio energy → particles retain more random drift
   - Bass could modulate flow field scale (wider waves on bass hits)

5. **Maintain visual quality**
   - Keep particle trails (#1) working with flow movement
   - Trails will now show smooth curves instead of random scribbles
   - Combine with #16 (Frequency-Banded) if both are implemented

### Time estimate:
20 minutes

---

## Alternatives considered

### Alternative 1: Swarm Behavior (#39)
**Why not:** Higher complexity (boids algorithm with cohesion/separation/alignment rules). Flow fields are more established and provide smooth, organic motion that's visually distinct from random walk.

### Alternative 2: Beat-Reactive Flash (#40)
**Why not:** Lower impact than flow fields for the core visual experience. Flashes are momentary; flow fields transform continuous movement. Better to establish base flow first, then add reactive enhancements.

---

## Dependencies
- Existing particle system in App.tsx
- simplex-noise package
- Existing frequency analysis (bassEnergy, midEnergy, trebleEnergy)
- Optional: Particle trails (#1) - they enhance flow field visuals

## Risks
- Simplex noise implementation might introduce subtle bugs - mitigated by using well-tested npm package
- Flow field could look too uniform - mitigated by proper inertia settings
- Performance: noise calculation per particle could be slow - mitigated by grid sampling with interpolation

---

## Success criteria
- [ ] Particles move in smooth, curved paths (not random walk jitter)
- [ ] Flow patterns slowly evolve over time even without audio
- [ ] Higher audio energy makes particles follow flow more closely
- [ ] Trails (if enabled) show smooth curves connecting flow paths
- [ ] Performance maintained above 30fps with 200 particles
- [ ] Flow field behavior is distinct and impressive vs random walk

---

## Next cycle notes
- After flow fields, #39 (Swarm Behavior) could add emergent clustering on top
- #40 (Beat-Reactive Flash) would add dramatic moments to the organic flow
- Consider user-adjustable flow parameters (scale, evolution speed, influence)
