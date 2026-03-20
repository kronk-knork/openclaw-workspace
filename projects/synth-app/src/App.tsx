import { useState, useEffect, useRef, useCallback } from 'react'
import { createNoise2D } from 'simplex-noise'
import './App.css'

// Rich color palettes with gradients
const PALETTES = {
  nebula: {
    bg: '#0a0a0f',
    primary: '#ff006e',
    secondary: '#8338ec',
    tertiary: '#3a86ff',
    glow: '#ff006e'
  },
  aurora: {
    bg: '#051a1a',
    primary: '#06ffa5',
    secondary: '#00d9ff',
    tertiary: '#7b2cbf',
    glow: '#06ffa5'
  },
  ember: {
    bg: '#1a0a05',
    primary: '#ff4d00',
    secondary: '#ff9500',
    tertiary: '#ff2e63',
    glow: '#ff4d00'
  },
  ocean: {
    bg: '#0a151f',
    primary: '#00d4ff',
    secondary: '#0099cc',
    tertiary: '#7b68ee',
    glow: '#00d4ff'
  },
  void: {
    bg: '#050505',
    primary: '#ffffff',
    secondary: '#888888',
    tertiary: '#444444',
    glow: '#ffffff'
  }
}

interface MoodParams {
  intensity: number    // 0-1: calm to intense
  density: number      // 0-1: sparse to dense
  chaos: number       // 0-1: ordered to chaotic
  color: keyof typeof PALETTES
  layers: {
    drone: boolean
    melodic: boolean
    rhythmic: boolean
  }
}

type FrequencyBand = 'bass' | 'mid' | 'treble'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  hue: number
  life: number
  maxLife: number
  connections: number[]
  history: { x: number; y: number }[]
  frequencyBand: FrequencyBand
  bandHue: number  // Band-specific hue override
}

interface Voice {
  osc: OscillatorNode
  gain: GainNode
  panner: StereoPannerNode
  lfo: OscillatorNode
  lfoGain: GainNode
  filter?: BiquadFilterNode
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const voicesRef = useRef<Voice[]>([])
  const baseFreqsRef = useRef<number[]>([])
  const particlesRef = useRef<Particle[]>([])
  const timeRef = useRef(0)
  const mouseRef = useRef({ x: 0, y: 0, isDown: false })
  const flowFieldRef = useRef<{ noise2D: ReturnType<typeof createNoise2D>; scale: number; timeScale: number } | null>(null)
  
  const [isPlaying, setIsPlaying] = useState(false)
  const [showControls, setShowControls] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [dragModulation, setDragModulation] = useState({ x: 0, y: 0, intensity: 0 })
  
  const [mood, setMood] = useState<MoodParams>({
    intensity: 0.5,
    density: 0.5,
    chaos: 0.3,
    color: 'nebula',
    layers: {
      drone: true,
      melodic: false,
      rhythmic: false
    }
  })

  const palette = PALETTES[mood.color]

  // Initialize audio
  const initAudio = useCallback(async () => {
    if (audioContextRef.current) return
    
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    audioContextRef.current = ctx
    
    const masterGain = ctx.createGain()
    masterGain.gain.value = 0.5
    masterGainRef.current = masterGain
    
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 512
    analyserRef.current = analyser
    
    masterGain.connect(analyser)
    analyser.connect(ctx.destination)
    
    createVoices(ctx, masterGain, mood)
  }, [mood])

  // Create organic voices - stacked layers
  const createVoices = (ctx: AudioContext, destination: GainNode, mood: MoodParams) => {
    // Stop existing voices
    voicesRef.current.forEach(v => {
      try { 
        v.osc.stop()
        if (v.lfo) v.lfo.stop()
      } catch (e) {}
    })
    voicesRef.current = []
    baseFreqsRef.current = []
    
    // Layer configurations
    const layerConfigs = {
      drone: {
        enabled: mood.layers.drone,
        baseNotes: [55, 65.41, 73.42, 82.41, 98, 110, 130.81],
        ratios: mood.chaos > 0.5 
          ? [1, 1.25, 1.5, 1.75, 2, 2.33, 2.66, 3]
          : [1, 1.5, 2, 2.5, 3, 4, 5, 6],
        waveforms: ['sine', 'triangle', 'sawtooth'] as OscillatorType[],
        filterType: 'lowpass' as BiquadFilterType,
        filterFreq: 200 + mood.intensity * 3000,
        numVoices: Math.floor(2 + mood.density * 4),
        lfoSpeed: 0.02,
        lfoDepth: 0.02,
        ampLfoSpeed: 0.1,
        ampLfoDepth: 0.1
      },
      melodic: {
        enabled: mood.layers.melodic,
        baseNotes: [98, 110, 130.81, 146.83, 164.81, 196, 220, 261.63],
        ratios: [1, 1.125, 1.25, 1.5, 1.667, 2],
        waveforms: ['sine', 'triangle'] as OscillatorType[],
        filterType: 'bandpass' as BiquadFilterType,
        filterFreq: 800 + mood.intensity * 4000,
        numVoices: Math.floor(2 + mood.density * 3),
        lfoSpeed: 3,
        lfoDepth: 0.005,
        ampLfoSpeed: 0.5,
        ampLfoDepth: 0.05
      },
      rhythmic: {
        enabled: mood.layers.rhythmic,
        baseNotes: [55, 65.41, 73.42, 82.41],
        ratios: [1, 1.5, 2, 2.5, 3, 3.5, 4],
        waveforms: ['sawtooth', 'square'] as OscillatorType[],
        filterType: 'lowpass' as BiquadFilterType,
        filterFreq: 150 + mood.intensity * 2000,
        numVoices: Math.floor(2 + mood.density * 4),
        lfoSpeed: 0.5,
        lfoDepth: 0.01,
        ampLfoSpeed: 2,
        ampLfoDepth: 0.3
      }
    }
    
    // Create voices for each enabled layer
    Object.entries(layerConfigs).forEach(([layerName, config]) => {
      if (!config.enabled) return
      
      const baseFreq = config.baseNotes[Math.floor(mood.intensity * (config.baseNotes.length - 1))]
      
      // Create filter for this layer
      const filter = ctx.createBiquadFilter()
      filter.type = config.filterType
      filter.frequency.value = config.filterFreq
      filter.Q.value = 1 + mood.chaos * 5
      filter.connect(destination)
      
      for (let i = 0; i < config.numVoices; i++) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const panner = ctx.createStereoPanner()
        const lfo = ctx.createOscillator()
        const lfoGain = ctx.createGain()
        
        const ratio = config.ratios[i % config.ratios.length] * (1 + Math.random() * mood.chaos * 0.2)
        const freq = baseFreq * ratio
        baseFreqsRef.current.push(freq)
        
        osc.frequency.value = freq
        osc.type = config.waveforms[i % config.waveforms.length]
        
        // Layer-specific LFO
        lfo.frequency.value = config.lfoSpeed + Math.random() * config.lfoSpeed
        lfoGain.gain.value = freq * config.lfoDepth * mood.intensity
        
        // Stereo spread
        panner.pan.value = (Math.random() - 0.5) * 2 * mood.density
        
        // Envelope
        const now = ctx.currentTime
        const attack = layerName === 'melodic' ? 0.1 : 0.5 + (1 - mood.intensity) * 2
        const sustain = 0.1 / config.numVoices * (0.5 + mood.intensity)
        
        gain.gain.setValueAtTime(0, now)
        gain.gain.linearRampToValueAtTime(sustain, now + attack)
        
        // Amplitude LFO
        const ampLfo = ctx.createOscillator()
        const ampLfoGain = ctx.createGain()
        ampLfo.frequency.value = config.ampLfoSpeed + Math.random() * config.ampLfoSpeed
        ampLfoGain.gain.value = config.ampLfoDepth * mood.intensity
        ampLfo.connect(ampLfoGain)
        ampLfoGain.connect(gain.gain)
        ampLfo.start(now)
        
        lfo.connect(lfoGain)
        lfoGain.connect(osc.frequency)
        osc.connect(gain)
        gain.connect(panner)
        panner.connect(filter)
        
        osc.start(now)
        lfo.start(now)
        
        voicesRef.current.push({ osc, gain, panner, lfo, lfoGain })
      }
    })
  }

  // Update voices on mood change
  useEffect(() => {
    if (!audioContextRef.current || !masterGainRef.current) return
    const timeout = setTimeout(() => {
      createVoices(audioContextRef.current!, masterGainRef.current!, mood)
    }, 150)
    return () => clearTimeout(timeout)
  }, [mood])

  // Toggle play
  const togglePlay = useCallback(async () => {
    if (!isPlaying) {
      await initAudio()
      if (audioContextRef.current?.state === 'suspended') {
        await audioContextRef.current.resume()
      }
      setIsPlaying(true)
    } else {
      await audioContextRef.current?.suspend()
      setIsPlaying(false)
    }
  }, [isPlaying, initAudio])

  // Main render loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    let animationId: number
    
    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)
    
    // Track mouse
    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      mouseRef.current = { 
        x: e.clientX - rect.left, 
        y: e.clientY - rect.top,
        isDown: mouseRef.current.isDown
      }
      
      // Drag modulation
      if (mouseRef.current.isDown && audioContextRef.current && isPlaying) {
        const centerX = canvas.width / 2
        const centerY = canvas.height / 2
        const dx = (mouseRef.current.x - centerX) / (canvas.width / 2)
        const dy = (mouseRef.current.y - centerY) / (canvas.height / 2)
        const distance = Math.min(Math.sqrt(dx * dx + dy * dy), 1)
        
        setDragModulation({ x: dx, y: dy, intensity: distance })
        
        // Modulate voices in real-time
        voicesRef.current.forEach((v, i) => {
          const baseFreq = baseFreqsRef.current[i] || 110
          v.panner.pan.value = dx * mood.density
          const pitchMult = 1 + dy * mood.chaos
          v.osc.frequency.setTargetAtTime(baseFreq * pitchMult, audioContextRef.current!.currentTime, 0.1)
        })
      }
    }
    
    const handleMouseDown = () => {
      mouseRef.current.isDown = true
      setIsDragging(true)
    }
    
    const handleMouseUp = () => {
      mouseRef.current.isDown = false
      setIsDragging(false)
      setDragModulation({ x: 0, y: 0, intensity: 0 })
      
      // Reset voices to base frequencies
      if (audioContextRef.current && isPlaying) {
        voicesRef.current.forEach((v, i) => {
          const baseFreq = baseFreqsRef.current[i] || 110
          v.panner.pan.setTargetAtTime(0, audioContextRef.current!.currentTime, 0.5)
          v.osc.frequency.setTargetAtTime(baseFreq, audioContextRef.current!.currentTime, 0.5)
        })
      }
    }
    
    canvas.addEventListener('mousemove', handleMouseMove)
    canvas.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mouseup', handleMouseUp)
    
    const draw = () => {
      animationId = requestAnimationFrame(draw)
      timeRef.current += 0.016
      const time = timeRef.current
      const width = canvas.width
      const height = canvas.height
      
      // Initialize flow field noise if not exists
      if (!flowFieldRef.current) {
        flowFieldRef.current = {
          noise2D: createNoise2D(),
          scale: 0.003,  // Grid cell size (larger = bigger flowing structures)
          timeScale: 0.0001  // Slow evolution speed
        }
      }
      const flowField = flowFieldRef.current
      
      // Get audio data
      let audioData: any = null
      let avgVolume = 0
      let bassEnergy = 0
      let midEnergy = 0
      let trebleEnergy = 0
      if (analyserRef.current && isPlaying) {
        audioData = new Uint8Array(analyserRef.current.frequencyBinCount)
        analyserRef.current.getByteFrequencyData(audioData)
        avgVolume = audioData.reduce((a: number, b: number) => a + b, 0) / audioData.length / 255
        
        // Split frequencies into three bands
        const bassEnd = Math.floor(audioData.length * 0.1)
        const midEnd = Math.floor(audioData.length * 0.5)
        bassEnergy = audioData.slice(0, bassEnd).reduce((a: number, b: number) => a + b, 0) / bassEnd / 255
        midEnergy = audioData.slice(bassEnd, midEnd).reduce((a: number, b: number) => a + b, 0) / (midEnd - bassEnd) / 255
        trebleEnergy = audioData.slice(midEnd).reduce((a: number, b: number) => a + b, 0) / (audioData.length - midEnd) / 255
      }
      
      // Simple static background - no flashing
      ctx.fillStyle = palette.bg
      ctx.fillRect(0, 0, width, height)
      
      // Subtle animated gradient overlay
      const pulsePhase = time * 0.3
      const bgGradient = ctx.createRadialGradient(
        width / 2 + Math.sin(pulsePhase) * 50,
        height / 2 + Math.cos(pulsePhase) * 50,
        0,
        width / 2, height / 2, Math.max(width, height)
      )
      bgGradient.addColorStop(0, palette.secondary + '08')
      bgGradient.addColorStop(0.5, 'transparent')
      bgGradient.addColorStop(1, palette.tertiary + '05')
      ctx.fillStyle = bgGradient
      ctx.fillRect(0, 0, width, height)
      
      // Layer 2: Animated glow orbs in background
      const numGlowOrbs = 3
      for (let i = 0; i < numGlowOrbs; i++) {
        const orbPhase = pulsePhase + i * (Math.PI * 2 / numGlowOrbs)
        const orbX = width / 2 + Math.cos(orbPhase * 0.5) * width * 0.3
        const orbY = height / 2 + Math.sin(orbPhase * 0.7) * height * 0.3
        const orbSize = 100 + avgVolume * 200 + Math.sin(orbPhase * 2) * 50
        const orbAlpha = 0.05 + avgVolume * 0.1
        
        const orbGrad = ctx.createRadialGradient(orbX, orbY, 0, orbX, orbY, orbSize)
        orbGrad.addColorStop(0, palette.primary + Math.floor(orbAlpha * 255).toString(16).padStart(2, '0'))
        orbGrad.addColorStop(1, 'transparent')
        
        ctx.fillStyle = orbGrad
        ctx.fillRect(0, 0, width, height)
      }
      
      // Spawn particles based on audio - more reactive
      const targetParticles = Math.floor(30 + mood.density * 100)
      const spawnRate = 0.05 + avgVolume * mood.intensity * 0.5
      if (particlesRef.current.length < targetParticles && Math.random() < spawnRate) {
        // Determine dominant frequency band for this spawn
        const totalEnergy = bassEnergy + midEnergy + trebleEnergy || 1
        const bassChance = bassEnergy / totalEnergy
        const midChance = midEnergy / totalEnergy
        
        let frequencyBand: FrequencyBand
        let spawnX: number
        let spawnY: number
        let vxBase: number
        let vyBase: number
        let bandHue: number
        
        const rand = Math.random()
        if (rand < bassChance) {
          // Bass: bottom region, particles rise
          frequencyBand = 'bass'
          spawnX = width * 0.2 + Math.random() * width * 0.6
          spawnY = height * 0.7 + Math.random() * height * 0.3  // Bottom 30%
          vxBase = (Math.random() - 0.5) * 2
          vyBase = -1 - Math.random() * 2  // Rise upward
          bandHue = Math.random() * 40 + 5  // Warm reds/oranges (5-45)
        } else if (rand < bassChance + midChance) {
          // Mids: middle region, horizontal drift
          frequencyBand = 'mid'
          spawnX = Math.random() < 0.5 
            ? Math.random() * width * 0.2  // Left side
            : width * 0.8 + Math.random() * width * 0.2  // Right side
          spawnY = height * 0.35 + Math.random() * height * 0.3  // Middle 30%
          vxBase = (Math.random() - 0.5) * 4  // Horizontal drift
          vyBase = (Math.random() - 0.5) * 2
          bandHue = Math.random() * 60 + 60  // Greens/yellows (60-120)
        } else {
          // Treble: top region, particles fall
          frequencyBand = 'treble'
          spawnX = width * 0.2 + Math.random() * width * 0.6
          spawnY = Math.random() * height * 0.3  // Top 30%
          vxBase = (Math.random() - 0.5) * 2
          vyBase = 1 + Math.random() * 2  // Fall downward
          bandHue = Math.random() * 80 + 200  // Cool blues/purples (200-280)
        }
        
        // Energy influences spawn rate per band
        const bandEnergy = frequencyBand === 'bass' ? bassEnergy : frequencyBand === 'mid' ? midEnergy : trebleEnergy
        const sizeBoost = bandEnergy * 15 + bassEnergy * 10  // Bass adds size too
        
        particlesRef.current.push({
          x: spawnX,
          y: spawnY,
          vx: vxBase * (1 + trebleEnergy),
          vy: vyBase * (1 + trebleEnergy),
          size: 3 + Math.random() * 8 + sizeBoost,
          hue: bandHue,
          life: 1,
          maxLife: 100 + Math.random() * 150 * (1 + avgVolume),
          connections: [],
          history: [],
          frequencyBand,
          bandHue
        })
      }
      
      // Update and draw particles
      const particles = particlesRef.current
      const maxHistoryLength = 25
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        
        // Flow field movement - replaces random walk
        const flowAngle = flowField.noise2D(
          p.x * flowField.scale, 
          p.y * flowField.scale + time * flowField.timeScale
        ) * Math.PI * 2  // Map noise to full 360°
        
        // Audio energy modulates flow field influence
        // High audio = particles follow flow more closely
        // Low audio = more random drift remains
        const audioInfluence = 0.3 + (bassEnergy + midEnergy + trebleEnergy) / 3 * 0.7
        
        // Apply flow force with inertia (particles don't instantly match flow)
        const flowForceX = Math.cos(flowAngle) * 0.15 * audioInfluence
        const flowForceY = Math.sin(flowAngle) * 0.15 * audioInfluence
        
        // Blend flow with existing velocity (inertia)
        p.vx = p.vx * 0.92 + flowForceX
        p.vy = p.vy * 0.92 + flowForceY
        
        // Reduced chaos (only for small perturbations now)
        p.vx += (Math.random() - 0.5) * mood.chaos * 0.15
        p.vy += (Math.random() - 0.5) * mood.chaos * 0.15
        
        // Band-specific behavior
        
        if (p.frequencyBand === 'bass') {
          // Bass particles: rise upward, affected by bass
          p.vy -= 0.1 * (1 + bassEnergy * 2)
          p.vx *= 0.98  // Less horizontal friction
        } else if (p.frequencyBand === 'mid') {
          // Mid particles: horizontal drift, respond to mids
          p.vx += Math.sin(time * 2 + i) * 0.2 * (1 + midEnergy)
          p.vy += Math.cos(time * 2 + i) * 0.1
        } else {
          // Treble particles: fall, high mouse reactivity
          p.vy += 0.05 * (1 + trebleEnergy)
        }
        
        // Store position history before moving
        p.history.push({ x: p.x, y: p.y })
        if (p.history.length > maxHistoryLength) {
          p.history.shift()
        }
        
        p.x += p.vx + Math.sin(time + i) * 0.5
        p.y += p.vy + Math.cos(time + i) * 0.5
        p.life -= 1 / p.maxLife
        
        // Mouse interaction - repel normally, attract on drag
        // Treble particles are more reactive to mouse
        const mouseReactivity = p.frequencyBand === 'treble' ? 1.5 : p.frequencyBand === 'mid' ? 1.0 : 0.7
        const dx = p.x - mouseRef.current.x
        const dy = p.y - mouseRef.current.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        const interactionDist = mouseRef.current.isDown ? 250 : 80
        
        if (dist < interactionDist) {
          const force = mouseRef.current.isDown ? 0.8 : 0.3
          const direction = mouseRef.current.isDown ? -1 : 1 // -1 = attract, 1 = repel
          p.vx += (dx / dist) * force * direction * mouseReactivity
          p.vy += (dy / dist) * force * direction * mouseReactivity
        }
        
        if (p.life <= 0 || p.x < -50 || p.x > width + 50 || p.y < -50 || p.y > height + 50) {
          particles.splice(i, 1)
          continue
        }
        
        // Draw particle trail with exponential alpha decay
        // Uses globalAlpha for proper transparency instead of relying on composite modes
        if (p.history.length > 1) {
          ctx.save()
          ctx.globalCompositeOperation = 'lighter'
          
          const baseAlpha = 0.2  // Higher base alpha for visible trails
          const decayRate = 0.85  // Exponential decay constant
          
          for (let h = 0; h < p.history.length; h++) {
            const histPoint = p.history[h]
            // Exponential decay: older points (lower h) fade faster
            // age = how many frames since this point was created
            const age = p.history.length - h - 1
            const alpha = baseAlpha * Math.pow(decayRate, age) * p.life
            const trailSize = p.size * p.life * (0.3 + (h / p.history.length) * 0.7)
            
            // Only draw if alpha is visible
            if (alpha > 0.01) {
              ctx.globalAlpha = alpha
              ctx.beginPath()
              ctx.arc(histPoint.x, histPoint.y, trailSize, 0, Math.PI * 2)
              ctx.fillStyle = `hsla(${p.bandHue}, 80%, 60%, 1)`
              ctx.shadowBlur = 10
              ctx.shadowColor = palette.glow
              ctx.fill()
            }
          }
          ctx.globalAlpha = 1  // Reset alpha
          ctx.restore()
        }
        
        // Draw particle with band-specific hue
        const alpha = p.life * 0.8
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2)
        ctx.fillStyle = `hsla(${p.bandHue}, 80%, 60%, ${alpha})`
        ctx.shadowBlur = 20 * p.life
        ctx.shadowColor = palette.glow
        ctx.fill()
        ctx.shadowBlur = 0
        
        // Connections
        if (mood.density > 0.3) {
          for (let j = i - 1; j >= 0; j--) {
            const p2 = particles[j]
            const cdx = p.x - p2.x
            const cdy = p.y - p2.y
            const cdist = Math.sqrt(cdx * cdx + cdy * cdy)
            const connectDist = 100 + mood.density * 100
            
            if (cdist < connectDist) {
              const lineAlpha = (1 - cdist / connectDist) * 0.3 * p.life * p2.life
              ctx.beginPath()
              ctx.moveTo(p.x, p.y)
              ctx.lineTo(p2.x, p2.y)
              ctx.strokeStyle = `hsla(${p.hue}, 60%, 50%, ${lineAlpha})`
              ctx.lineWidth = 1
              ctx.stroke()
            }
          }
        }
      }
      
      // Audio-reactive center orb with layers
      const orbSize = 50 + avgVolume * 150 * mood.intensity
      
      // Outer glow
      const outerGradient = ctx.createRadialGradient(
        width / 2, height / 2, 0,
        width / 2, height / 2, orbSize * 2
      )
      outerGradient.addColorStop(0, palette.primary + '10')
      outerGradient.addColorStop(0.5, palette.secondary + '08')
      outerGradient.addColorStop(1, 'transparent')
      ctx.fillStyle = outerGradient
      ctx.fillRect(0, 0, width, height)
      
      // Main orb
      const orbGradient = ctx.createRadialGradient(
        width / 2, height / 2, 0,
        width / 2, height / 2, orbSize
      )
      orbGradient.addColorStop(0, palette.primary + '60')
      orbGradient.addColorStop(0.4, palette.secondary + '40')
      orbGradient.addColorStop(1, 'transparent')
      
      ctx.beginPath()
      ctx.arc(width / 2, height / 2, orbSize, 0, Math.PI * 2)
      ctx.fillStyle = orbGradient
      ctx.fill()
      
      // Core
      ctx.beginPath()
      ctx.arc(width / 2, height / 2, orbSize * 0.3, 0, Math.PI * 2)
      ctx.fillStyle = palette.primary + '80'
      ctx.shadowBlur = 50
      ctx.shadowColor = palette.glow
      ctx.fill()
      ctx.shadowBlur = 0
      
      // Expanding wave rings
      if (isPlaying) {
        const numRings = 5
        for (let i = 0; i < numRings; i++) {
          const ringTime = (time * 1.5 + i * (1 / numRings)) % 2
          const ringSize = ringTime * 200 * (1 + avgVolume)
          const ringAlpha = (1 - ringTime / 2) * 0.4 * avgVolume
          
          ctx.beginPath()
          ctx.arc(width / 2, height / 2, ringSize, 0, Math.PI * 2)
          ctx.strokeStyle = `hsla(${parseInt(palette.primary.slice(1), 16) % 360}, 70%, 50%, ${ringAlpha})`
          ctx.lineWidth = 3
          ctx.stroke()
        }
      }
      
      // Frequency bars around the orb
      if (audioData && isPlaying) {
        const numBars = 32
        const barRadius = orbSize + 30
        
        for (let i = 0; i < numBars; i++) {
          const angle = (i / numBars) * Math.PI * 2
          const audioIndex = Math.floor((i / numBars) * audioData.length)
          const barHeight = (audioData[audioIndex] / 255) * 80 * mood.intensity
          
          const x1 = width / 2 + Math.cos(angle) * barRadius
          const y1 = height / 2 + Math.sin(angle) * barRadius
          const x2 = width / 2 + Math.cos(angle) * (barRadius + barHeight)
          const y2 = height / 2 + Math.sin(angle) * (barRadius + barHeight)
          
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.strokeStyle = `hsla(${parseInt(palette.primary.slice(1), 16) % 360 + i * 5}, 70%, 60%, ${0.3 + avgVolume * 0.5})`
          ctx.lineWidth = 4
          ctx.lineCap = 'round'
          ctx.stroke()
        }
      }
      
      // Drag modulation indicator
      if (isDragging) {
        ctx.beginPath()
        ctx.moveTo(width / 2, height / 2)
        ctx.lineTo(
          width / 2 + dragModulation.x * 100,
          height / 2 + dragModulation.y * 100
        )
        ctx.strokeStyle = palette.primary + '60'
        ctx.lineWidth = 2
        ctx.setLineDash([5, 5])
        ctx.stroke()
        ctx.setLineDash([])
        
        // Modulation intensity ring
        ctx.beginPath()
        ctx.arc(width / 2, height / 2, 100 + dragModulation.intensity * 50, 0, Math.PI * 2)
        ctx.strokeStyle = palette.glow + '40'
        ctx.lineWidth = 3
        ctx.stroke()
      }
    }
    
    draw()
    
    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('mousemove', handleMouseMove)
      canvas.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [mood, isPlaying, palette, isDragging])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      voicesRef.current.forEach(v => {
        try { v.osc.stop(); v.lfo.stop() } catch (e) {}
      })
      if (audioContextRef.current?.state !== 'closed') {
        audioContextRef.current?.close()
      }
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        togglePlay()
      } else if (e.key === '1') {
        setMood(prev => ({ ...prev, layers: { ...prev.layers, drone: !prev.layers.drone } }))
      } else if (e.key === '2') {
        setMood(prev => ({ ...prev, layers: { ...prev.layers, melodic: !prev.layers.melodic } }))
      } else if (e.key === '3') {
        setMood(prev => ({ ...prev, layers: { ...prev.layers, rhythmic: !prev.layers.rhythmic } }))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [togglePlay, setMood])

  return (
    <div 
      className="relative w-screen h-screen overflow-hidden"
      style={{ background: palette.bg }}
    >
      {/* Full-screen canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
      />
      
      {/* Center play button - only visible when paused */}
      {!isPlaying && (
        <button
          onClick={togglePlay}
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 group z-10"
        >
          <div className="
            w-24 h-24 rounded-full transition-all duration-500
            flex items-center justify-center
            scale-100 group-hover:scale-110
          "
          style={{
            background: `radial-gradient(circle, ${palette.primary}40 0%, transparent 70%)`,
            boxShadow: `0 0 60px ${palette.glow}40, inset 0 0 40px ${palette.primary}20`
          }}
          >
            <span className="text-4xl text-white/90 drop-shadow-lg">
              ▶
            </span>
          </div>
          {/* Pulse ring */}
          <div 
            className="absolute inset-0 rounded-full animate-pulse-slow opacity-20"
            style={{ 
              background: `radial-gradient(circle, ${palette.primary}40 0%, transparent 70%)`,
              animationDuration: '3s'
            }}
          />
        </button>
      )}
      
      {/* Right edge controls - minimal, expands on hover */}
      <div 
        className={`
          absolute right-0 top-1/2 transform -translate-y-1/2
          transition-all duration-500 ease-out z-20
          ${showControls ? 'translate-x-0' : 'translate-x-[calc(100%-40px)]'}
        `}
      >
        {/* Hover trigger area - only this triggers the expand */}
        <div 
          className="absolute left-0 top-0 bottom-0 w-10 cursor-pointer"
          onMouseEnter={() => setShowControls(true)}
          onMouseLeave={() => setShowControls(false)}
        />
        <div 
          className="flex items-center gap-4 pr-4 py-6 rounded-l-2xl border-l border-y border-white/10"
          style={{ 
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(20px)',
            boxShadow: `-10px 0 40px ${palette.glow}10`
          }}
          onMouseEnter={() => setShowControls(true)}
          onMouseLeave={() => setShowControls(false)}
        >
          {/* Expand indicator */}
          <div className="w-8 flex flex-col items-center justify-center gap-1">
            <div className="w-1 h-8 rounded-full bg-white/20" />
            <div className="w-1 h-8 rounded-full bg-white/20" />
          </div>
          
          {/* Controls panel */}
          <div className="w-48 space-y-6">
            {/* Color palette - horizontal */}
            <div className="flex gap-2">
              {Object.entries(PALETTES).map(([name, colors]) => (
                <button
                  key={name}
                  onClick={() => setMood({ ...mood, color: name as keyof typeof PALETTES })}
                  className={`
                    w-8 h-8 rounded-full transition-all duration-300
                    ${mood.color === name ? 'scale-110 ring-2 ring-white' : 'opacity-50 hover:opacity-100'}
                  `}
                  style={{ 
                    background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                    boxShadow: mood.color === name ? `0 0 15px ${colors.glow}` : 'none'
                  }}
                  title={name}
                />
              ))}
            </div>
            
            {/* Layer toggles */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-white/40 text-xs uppercase tracking-wider">Layers</label>
                <span className="text-white/20 text-[10px]">1 2 3</span>
              </div>
              <div className="space-y-1">
                {(['drone', 'melodic', 'rhythmic'] as const).map((layer) => (
                  <button
                    key={layer}
                    onClick={() => setMood({ 
                      ...mood, 
                      layers: { ...mood.layers, [layer]: !mood.layers[layer] }
                    })}
                    className={`
                      w-full px-3 py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-between
                      ${mood.layers[layer] 
                        ? 'bg-white/20 text-white' 
                        : 'bg-white/5 text-white/40 hover:text-white/70'
                      }
                    `}
                  >
                    <span>{layer.charAt(0).toUpperCase() + layer.slice(1)}</span>
                    <span className={`w-2 h-2 rounded-full ${mood.layers[layer] ? 'bg-green-400' : 'bg-white/20'}`} />
                  </button>
                ))}
              </div>
            </div>
            
            {/* Three sliders */}
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-white/40 text-xs uppercase tracking-wider">Intensity</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={mood.intensity}
                  onChange={(e) => setMood({ ...mood, intensity: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-white/40 text-xs uppercase tracking-wider">Density</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={mood.density}
                  onChange={(e) => setMood({ ...mood, density: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-white/40 text-xs uppercase tracking-wider">Chaos</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={mood.chaos}
                  onChange={(e) => setMood({ ...mood, chaos: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Title */}
      <div className="absolute top-8 left-8">
        <h1 
          className="text-3xl font-light tracking-[0.3em]"
          style={{ 
            background: `linear-gradient(90deg, ${palette.primary}, ${palette.secondary})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          SONYA
        </h1>
        <p className="text-xs text-white/30 mt-1 tracking-widest">
          {isPlaying 
            ? `PLAYING: ${Object.entries(mood.layers).filter(([_, v]) => v).map(([k]) => k).join(' + ').toUpperCase() || 'NONE'}`
            : 'CLICK TO PLAY'
          }
        </p>
      </div>
      
      {/* Particle count indicator */}
      <div className="absolute top-8 right-8 text-right">
        <p className="text-xs text-white/20 tracking-widest">PARTICLES</p>
        <p className="text-2xl font-mono text-white/40">
          {particlesRef.current.length.toString().padStart(3, '0')}
        </p>
      </div>
    </div>
  )
}

export default App
