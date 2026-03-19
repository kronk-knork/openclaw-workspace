# Sonya Brainstorm - 2026-03-19

## 🎨 Visual Evolution Ideas

### 1. Particle Trails / Motion Blur
- Store last N positions per particle
- Draw fading trail behind each particle
- Implementation: circular buffer of positions per particle
- Could use canvas composite operations (lighter, screen)
- Performance: limit trail length based on device capability

### 2. Frequency-Based Color Shifting  
- Map FFT frequency bands to hue shifts
- Bass = warm colors, treble = cool colors
- Already have bassEnergy/trebleEnergy variables - can use these
- Smooth transitions between colors based on dominant frequency

### 3. Background Noise Texture
- Simplex/perlin noise for subtle background movement
- Can drive: background color shifts, glow orb positions, particle flow fields
- Would add organic "breathing" quality

### 4. Visual Shaders (WebGL)
- Fragment shaders for complex visual effects
- Bloom, chromatic aberration, film grain
- Could use Three.js or raw WebGL for performance
- Consider: is this scope creep for current architecture?

### 5. Reactive Waveforms
- Draw the actual waveform shape on screen
- Could replace or augment the frequency bars
- Lissajous patterns when showing stereo field

---

## 🎵 Audio Evolution Ideas

### 6. Audio Synthesis Variations
- Add oscillator types: FM synthesis, additive
- Reverb via convolution or algorithmic (freeverb)
- Delay/echo effect
- Bitcrusher for lo-fi mode

### 7. Preset Save/Load System
- Save mood params to localStorage
- Named presets with descriptions
- Could add UI for preset management
- Shareable via URL encoding of params

### 8. MIDI Controller Support
- Map CC messages to parameters
- Physical knobs/sliders for live performance
- Web MIDI API is widely supported now

### 9. Audio Input Processing
- Microphone input analysis
- React to voice/music from external source
- Band-pass filter to isolate frequency ranges

---

## ⌨️ UX Evolution Ideas

### 10. Enhanced Keyboard Shortcuts
- Q/W/E = quick preset switches
- Arrow keys for parameter nudging
- Shift+1-3 for exclusive layer selection (one at a time)
- Visual keyboard overlay showing shortcuts

### 11. Gesture Support
- Touch/swipe for mobile
- Pinch to zoom (particle density)
- Multi-touch for multi-parameter control

### 12. Responsive Design
- Mobile-optimized controls (bottom drawer)
- Tablet split-view potential
- Smaller screen considerations

---

## ⚡ Performance Ideas

### 13. Particle Culling
- Only update/draw visible particles
- Spatial partitioning (grid-based)
- Reduce particle count on low-end devices

### 14. Canvas Optimization
- Use `willReadFrequently` hint
- Batch similar draw operations
- Consider OffscreenCanvas for worker-based rendering

### 15. Audio Worklet
- Move audio processing to AudioWorklet
- Smoother performance, no main thread blocking
- Better for complex synthesis

---

## 🎯 Highest Impact Recommendations

### Priority 1: Particle Trails
- Visually striking, moderate complexity
- Builds on existing particle system
- Low risk, high reward

### Priority 2: Frequency Color Shifting  
- Uses existing audio data
- Adds "reactive" feel to visuals
- Very low implementation risk

### Priority 3: Preset System
- Practical for usability
- localStorage is simple
- Makes app feel "complete"

### Priority 4: Audio Variations (Reverb/Delay)
- Big impact on sound quality
- Web Audio API has built-in nodes
- Moderate complexity

### Priority 5: Background Noise Texture
- Organic feel improvement
- Simplex noise is lightweight
- Adds atmosphere without complexity
