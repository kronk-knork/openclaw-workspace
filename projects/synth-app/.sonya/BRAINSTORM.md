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

---

## 🆕 New Ideas (2026-03-19)

### 🌈 Visual Evolution Ideas

### 16. Frequency-Banded Particle Emission
- Particles emit from different screen regions based on frequency
- Bass pulls particles from bottom, treble from top
- Creates "frequency landscape" effect
- Builds on: #2 (Frequency Color Shifting), #1 (Particle Trails)

### 17. Flow Field Particle Movement
- Replace random walk with noise-driven flow fields
- Particles follow simplex noise vectors that slowly evolve
- Audio can push/distort the flow field
- Builds on: #3 (Background Noise Texture), #1 (Particle Trails)

### 18. Amplitude-Gated Particle Birth
- Particles spawn based on audio peaks (beat detection)
- On a beat hit, burst of new particles
- Death: particles fade out naturally
- Creates rhythmic visual pulse
- Builds on: #1 (Particle Trails)

### 19. Multi-Layer Color Palettes
- Define complete color themes (not just shifting hue)
- Palettes: "Midnight", "Sunset", "Neon", "Pastel Dream"
- Smooth transitions between palettes based on audio mood
- Builds on: #2 (Frequency Color Shifting)

### 20. Reactive Geometry Overlay
- Simple geometric shapes (triangles, circles) that pulse with audio
- Shapes positioned behind particles, not interfering with them
- Line thickness/bloom tied to amplitude
- Builds on: #5 (Reactive Waveforms)

### 21. Chromatic Aberration on Peaks
- RGB channel separation on loud transients
- Subtle effect, intensifies only on peaks
- Could use simple canvas offset trick or shaders
- Builds on: #4 (Visual Shaders), #2 (Frequency Color Shifting)

### 22. Glow Orb Sound Source Visualization
- Glow orbs positioned based on sound source characteristics
- Stereo panning visualized as orb horizontal position
- Frequency content visualized as orb vertical position
- Builds on: #5 (Reactive Waveforms)

---

### 🎵 Audio Evolution Ideas

### 23. Stereo Panning Control
- Add left/right pan to each layer
- Visual feedback: orb X position = pan position
- Creates spatial soundscape

### 24. ADSR Envelope Controls
- Attack, Decay, Sustain, Release for each layer
- More expressive melodic patterns
- Visual: envelope shape displayed somewhere

### 25. Beat-Tempo Detection
- Analyze incoming audio for tempo
- Auto-sync visual pulses to detected beat
- Could also quantize particle spawning to tempo

### 26. Bitcrushed/Lo-Fi Mode Toggle
- Add lo-fi mode with bitcrusher effect
- Changes both audio character and visual style
- Retro aesthetic: scanlines, color quantization

### 27. Oscillator Detune for Richness
- Slight detune on oscillators for chorus effect
- Creates thicker, more interesting drone sound
- Amount of detune could be user-controlled

---

### ⌨️ UX Evolution Ideas

### 28. Preset Morphing Transitions
- Animate smoothly between presets over 2-3 seconds
- All parameters lerp between values
- Creates DJ-like crossfade effect

### 29. Screenshot/Export Feature
- Capture current visual state as PNG
- Maybe even GIF export of 5-second loop
- Shareable visuals

### 30. Help Overlay / Keyboard Cheatsheet
- Press ? or H to show overlay
- Lists all keyboard shortcuts
- Shows current parameter values

### 31. Mobile Bottom Drawer Controls
- Move controls to bottom drawer on mobile
- Swipe up to reveal
- Touch-friendly slider controls

### 32. Fullscreen Mode
- Toggle fullscreen with F key or button
- Hide all UI except minimal play/pause
- Immersive visual experience

---

### ⚡ Performance Ideas

### 33. Spatial Partitioning for Particles
- Grid-based spatial hash for collision/interaction
- Only check nearby particles for interactions
- Enables more particles with same performance

### 34. GPU Particle Rendering (WebGL)
- Move particle system to WebGL for GPU acceleration
- 10x+ particle counts possible
- Would need to restructure rendering pipeline

### 35. Adaptive Quality System
- Detect frame rate drops automatically
- Reduce particle count or trail length temporarily
- Recover gracefully when headroom returns

---

### 🔗 Ideas That Connect Multiple Systems

### 36. Visual-Audio Coupling
- Particles can influence sound (particle density → filter cutoff)
- Bidirectional: audio affects visuals, visuals affect audio
- Creates emergent, organic behavior

### 37. State Snapshot URLs
- Encode all parameters in URL hash
- Shareable states: `sonya.app/#drone=sine&melody=saw&color=neon`
- Easy preset sharing without localStorage

### 38. Audio-Reactive Physics Constants
- Gravity, repulsion strength, friction all modulated by audio
- Bass = stronger gravity, treble = more repulsion
- Makes physics "breathe" with the music

---

## 🎯 Top 5 Priorities (Updated)

### Priority 1: Frequency-Banded Particle Emission (#16)
- Creates "frequency landscape" where different frequency bands dominate different screen regions
- Builds on existing audio analysis and particle system
- Visually striking, immediately impressive
- Risk: Low (uses existing systems)

### Priority 2: Preset Morphing Transitions (#28)
- Makes the preset system feel premium
- Smooth interpolation between any two presets
- Enables live "mixing" of presets
- Risk: Low (localStorage already exists, just add interpolation)

### Priority 3: Flow Field Particle Movement (#17)
- Major visual upgrade over random walk
- Creates organic, flowing particle behavior
- Audio can push/distort the flow field
- Risk: Medium (simplex noise implementation)

### Priority 4: ADSR Envelope Controls (#24)
- Transforms simple oscillators into expressive instruments
- Major audio quality improvement
- Attack/decay on particle spawning tied to envelope
- Risk: Medium (new audio concept to implement)

### Priority 5: Adaptive Quality System (#35)
- Solves "works on my machine" problems
- Automatic quality adjustment based on frame rate
- Users get best experience without configuration
- Risk: Low (just monitoring and adjusting existing values)
