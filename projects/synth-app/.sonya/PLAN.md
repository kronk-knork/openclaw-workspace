# Sonya Plan

## Current Cycle
**Date:** 2026-03-19
**Selected from BRAINSTORM.md priority:** #1 — Frequency-Banded Particle Emission (#16)

---

## Selected Feature

### Feature Name: Frequency-Banded Particle Emission

**Priority:** #1 (highest priority - creates "frequency landscape" effect)

**Problem it solves:** Currently particles spawn uniformly across the screen. By tying particle emission regions to frequency bands (bass, mids, treble), different screen regions become visually dominated by different audio frequencies. This creates a spatial "frequency landscape" that's immediately impressive and musically meaningful.

**What to implement:**
Restructure particle spawning so that different frequency bands pull particles from different screen regions. Bass pulls particles upward from the bottom, treble dominates the top, creating a visual representation of the frequency spectrum.

### Files to modify:
- `src/App.tsx` - Particle system with frequency-banded emission logic

### Implementation steps:
1. **Map frequency bands to screen regions**
   - Bass (20-250Hz) → bottom 50% of screen, particles rise
   - Mids (250Hz-4kHz) → middle 30% of screen, particles drift horizontally  
   - Treble (4kHz-20kHz) → top 50% of screen, particles fall
   - Use existing `bassEnergy`, `midEnergy`, `trebleEnergy` variables

2. **Modify particle spawn logic**
   - Each particle carries a `frequencyBand: 'bass' | 'mid' | 'treble'` tag
   - Spawn position influenced by energy of corresponding band
   - High bass energy → more particles spawn at bottom
   - High treble energy → more particles spawn at top

3. **Update particle behavior by frequency band**
   - Bass-tagged particles: affected more by vertical forces, rise slowly
   - Mid-tagged particles: horizontal drift, medium reactivity
   - Treble-tagged particles: fall quickly, high reactivity to mouse

4. **Visual differentiation by band**
   - Bass particles: warmer colors (reds, oranges)
   - Mid particles: neutral colors (greens, yellows)
   - Treble particles: cooler colors (blues, purples)
   - Color shifts based on dominant frequency at any moment

5. **Smooth transitions**
   - Particles don't switch bands abruptly
   - Use energy threshold for band switching (prevent flickering)
   - Blend colors when particle is influenced by multiple bands

### Time estimate:
20 minutes

---

## Alternatives considered

### Alternative 1: Particle Trails (#1)
**Why not:** Already has a plan drafted. Frequency-Banded Emission is higher impact and still foundational. Trails (#1) remains a good follow-up since it builds on this.

### Alternative 2: Flow Field Movement (#17)
**Why not:** Higher complexity (simplex noise implementation). Frequency-Banded Emission delivers visual impact faster with lower risk.

---

## Dependencies
- Existing particle system in App.tsx
- Existing frequency analysis (`bassEnergy`, `midEnergy`, `trebleEnergy`)
- Canvas rendering context

## Risks
- Band boundaries may cause visible "zones" - mitigated by color blending
- Particle distribution may favor one band too heavily - mitigated by minimum spawn rates per band

---

## Success criteria
- [ ] Particles visually concentrate in screen regions corresponding to dominant frequencies
- [ ] High bass → visible particle buildup at bottom
- [ ] High treble → visible particle concentration at top
- [ ] Color coding clearly distinguishes bass/mid/treble particles
- [ ] Smooth transitions between frequency dominance (no jarring switches)
- [ ] Performance maintained above 30fps with 200 particles

---

## Next cycle notes
- After this, #1 (Particle Trails) would enhance the effect by showing motion paths
- #17 (Flow Fields) could next replace random walk with noise-driven movement
- Consider user-adjustable band boundaries as future enhancement
