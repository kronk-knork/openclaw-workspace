# Sonya Plan

## Current Cycle
**Date:** 2026-03-19
**Selected from BRAINSTORM.md priority:** #1 (tied highest priority, foundational for other features)

---

## Selected Feature

### Feature Name: Particle Trails / Motion Blur

**Priority:** #1 (Visual Evolution - foundational building block)

**Problem it solves:** Currently particles teleport between positions each frame, creating jarring, disconnected motion. Trails create visual history, making particle movement feel continuous and organic. This also lays groundwork for flow fields (#17) and frequency-banded emission (#16).

**What to implement:**
Add position history tracking to each particle. Store last 8-12 positions and render them with progressively fading opacity, creating smooth motion trails. Use circular buffers for memory efficiency.

### Files to modify:
- `src/App.tsx` - Main particle system with trail rendering

### Implementation steps:
1. **Add position history array to Particle type**
   - Add `history: {x: number, y: number}[]` field
   - Initialize as empty array in particle factory
   - Limit history length to 10 positions (circular buffer behavior)

2. **Update particle update logic**
   - Before moving particle, push current position to history
   - Trim history to max length
   - History should store world positions (after mouse attraction/repulsion)

3. **Add trail rendering in drawParticles**
   - Before drawing main particle, draw trail
   - Loop through history backwards (oldest first)
   - Calculate alpha: `0.1 * (index / historyLength)` fading from 0.1 to ~0.5
   - Use smaller circle size for trail points
   - Use `globalCompositeOperation: 'lighter'` for glow blending

4. **Add performance guard**
   - Only compute trails every 2nd frame if frame rate drops
   - Reduce trail length on low-end devices (detect via frame time)

### Time estimate:
20 minutes

---

## Alternatives considered

### Alternative 1: Frequency-Banded Particle Emission (#16)
**Why not:** Requires restructuring particle spawning logic around frequency analysis regions. Better to build foundational trail system first since #16 and #17 both depend on it.

### Alternative 2: Flow Field Particle Movement (#17)
**Why not:** Requires simplex noise implementation. Higher complexity. Trails are simpler and still visually impactful.

---

## Dependencies
- Existing particle system in App.tsx
- Canvas rendering context (already in use)

## Risks
- Performance impact with many particles × trail history - mitigated via adaptive length
- Memory increase from storing position history - bounded by fixed array size

---

## Success criteria
- [ ] Particles display visible trailing history when moving
- [ ] Trail opacity fades smoothly from tail to head
- [ ] No frame rate drop below 30fps with 200 particles and trails
- [ ] Trails interact correctly with mouse repulsion/attraction (trails follow particle)
- [ ] No visual glitches or ghosting on trail rendering

---

## Next cycle notes
- If trails perform well, consider #16 (frequency-banded emission) next
- Trail length could become user-adjustable parameter
- Consider adding color gradient along trail based on velocity
