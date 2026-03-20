# Sonya Plan

## Current Cycle
**Date:** 2026-03-20
**Selected from BRAINSTORM.md priority:** #1 — Trail Alpha Fix (#89)

---

## Selected Feature

### Feature Name: Trail Alpha Exponential Decay

**Priority:** #1 (highest - CRITICAL, currently broken)

**Problem it solves:** Currently trails are broken - alpha too low with 'lighter' composite operation. Trails either don't appear or look washed out. The fix is to use `globalAlpha` with exponential decay curve instead of relying on composite modes to handle transparency.

**What to implement:**
Fix the particle trail rendering by implementing proper alpha decay. Each trail segment fades exponentially rather than relying on additive blending to create visibility.

### Files to modify:
- `src/App.tsx` - Trail rendering logic in particle system

### Implementation steps:
1. **Identify current trail implementation**
   - Find where trails are drawn (likely in particle update/render loop)
   - Current approach probably uses `globalCompositeOperation = 'lighter'`
   - Remove or reduce reliance on composite mode for alpha

2. **Implement exponential alpha decay**
   - Formula: `alpha = baseAlpha * Math.pow(0.85, age)`
   - `baseAlpha` should be higher than current (e.g., 0.15-0.3)
   - `age` = number of frames since trail point was created
   - Use `globalAlpha` on the context before drawing trail segments

3. **Remove/additive composite conflict**
   - Keep `globalCompositeOperation = 'lighter'` for glow effect
   - But DON'T rely on it for trail visibility
   - Draw each trail segment with its own globalAlpha

4. **Adjust for trail length**
   - Current trail length (likely 20-30 points) is good
   - Verify decay rate creates visible trails for 1-2 seconds
   - Too fast decay = no trails, too slow = smearing

5. **Test with particle motion**
   - Trails should show smooth curves on flow field movement
   - Fast particles = longer visible trails
   - Slow particles = shorter trails
   - Verify trails don't "smear" when particles pause

### Time estimate:
20 minutes

---

## Alternatives considered

### Alternative 1: Motion Blur via Composite Stacking (#90)
**Why not:** More complex, requires multiple renders per frame. Exponential decay fix is simpler and solves the immediate problem.

### Alternative 2: Additive Glow Pass (#92)
**Why not:** Requires separate canvas layer and blur operation. Overkill for fixing trail visibility - should try simpler fixes first.

---

## Dependencies
- Existing particle system in App.tsx
- Current trail buffer implementation (circular array per particle)
- Particle position storage (x, y history)

## Risks
- If trail buffer isn't implemented yet, this will be harder
- May need to also check if canvas context is being cleared between frames
- 0.85 decay constant might need tuning - keep it adjustable

---

## Success criteria
- [ ] Trails visible with 200 particles
- [ ] Trail alpha fades smoothly from bright to transparent
- [ ] No "smearing" when particles pause
- [ ] Trails show smooth curves with flow field movement
- [ ] Performance maintained above 30fps
- [ ] Fixes the "broken trails" issue from BRAINSTORM

---

## Next cycle notes
- After trail fix, Motion Blur (#90) becomes viable
- Beat-Trail Intensity (#110) can combine with beat detection
- Flow fields (#17) trails will look much better with proper alpha
