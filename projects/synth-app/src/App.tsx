import { useState, useEffect, useRef, useCallback } from 'react'
import './App.css'

// Organic color palettes
const PALETTES = {
  dawn: { bg: '#1a1a2e', primary: '#e94560', secondary: '#533483', accent: '#0f3460' },
  forest: { bg: '#0f2027', primary: '#4ecca3', secondary: '#45b7a0', accent: '#2c5f2d' },
  ocean: { bg: '#0a192f', primary: '#64ffda', secondary: '#8892b0', accent: '#112240' },
  ember: { bg: '#1a0f0f', primary: '#ff6b35', secondary: '#f7931e', accent: '#4a1c1c' },
}

// Simplified mood parameters
interface MoodParams {
  energy: number      // 0-1: calm to intense
  complexity: number  // 0-1: simple to rich
  space: number       // 0-1: dry to spacious
  color: keyof typeof PALETTES
}

interface Voice {
  osc: OscillatorNode
  gain: GainNode
  panner: StereoPannerNode
  lfo: OscillatorNode
  lfoGain: GainNode
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  hue: number
  life: number
  maxLife: number
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const voicesRef = useRef<Voice[]>([])
  const particlesRef = useRef<Particle[]>([])
  const timeRef = useRef(0)
  
  const [isPlaying, setIsPlaying] = useState(false)
  const [showControls, setShowControls] = useState(false)
  const [mood, setMood] = useState<MoodParams>({
    energy: 0.5,
    complexity: 0.5,
    space: 0.5,
    color: 'dawn'
  })
  const moodRef = useRef(mood)
  
  // Keep mood ref in sync
  useEffect(() => {
    moodRef.current = mood
  }, [mood])

  const palette = PALETTES[mood.color]

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Stop all voices
      voicesRef.current.forEach(v => {
        try {
          v.osc.stop()
          v.lfo.stop()
          v.osc.disconnect()
          v.lfo.disconnect()
          v.gain.disconnect()
          v.panner.disconnect()
        } catch (e) {}
      })
      voicesRef.current = []
      
      // Close audio context
      if (audioContextRef.current?.state !== 'closed') {
        audioContextRef.current?.close()
      }
    }
  }, [])

  // Initialize audio
  const initAudio = useCallback(async () => {
    if (audioContextRef.current) return
    
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    audioContextRef.current = ctx
    
    const masterGain = ctx.createGain()
    masterGain.gain.value = 0.3
    masterGainRef.current = masterGain
    
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    analyserRef.current = analyser
    
    masterGain.connect(analyser)
    analyser.connect(ctx.destination)
    
    // Create drone based on mood
    createVoices(ctx, masterGain, mood)
  }, [mood])

  // Create organic voices with LFOs
  const createVoices = (ctx: AudioContext, destination: GainNode, mood: MoodParams) => {
    // Clear existing voices
    voicesRef.current.forEach(v => {
      try {
        v.osc.stop()
        v.lfo.stop()
      } catch (e) {}
    })
    voicesRef.current = []
    
    const numVoices = Math.floor(3 + mood.complexity * 8)
    const baseFreq = 110 * Math.pow(2, Math.floor(mood.energy * 3))
    
    for (let i = 0; i < numVoices; i++) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const panner = ctx.createStereoPanner()
      
      // LFO for pitch drift
      const lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      
      // Organic frequency distribution
      const ratio = 1 + (i / numVoices) * mood.complexity * 2
      const freq = baseFreq * ratio * (0.98 + Math.random() * 0.04)
      osc.frequency.value = freq
      
      // LFO settings - slow drift
      lfo.frequency.value = 0.1 + Math.random() * 0.3
      lfoGain.gain.value = freq * 0.02 * mood.energy
      
      // Stereo spread
      panner.pan.value = (i / (numVoices - 1) - 0.5) * 2 * mood.space
      
      // Gentle volume envelope
      const now = ctx.currentTime
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(0.08 / numVoices, now + 2)
      
      // Connect LFO to pitch
      lfo.connect(lfoGain)
      lfoGain.connect(osc.frequency)
      
      // Connect audio chain
      osc.connect(gain)
      gain.connect(panner)
      panner.connect(destination)
      
      // Start
      osc.start(now)
      lfo.start(now)
      
      voicesRef.current.push({ osc, gain, panner, lfo, lfoGain })
    }
  }

  // Update voices when mood changes
  useEffect(() => {
    if (!audioContextRef.current || !masterGainRef.current) return
    
    // Debounced recreation
    const timeout = setTimeout(() => {
      createVoices(audioContextRef.current!, masterGainRef.current!, mood)
    }, 100)
    
    return () => clearTimeout(timeout)
  }, [mood])

  // Toggle play
  const togglePlay = useCallback(async () => {
    if (!isPlaying) {
      await initAudio()
      await audioContextRef.current?.resume()
      setIsPlaying(true)
    } else {
      await audioContextRef.current?.suspend()
      setIsPlaying(false)
    }
  }, [isPlaying, initAudio])

  // Particle system
  const updateParticles = (ctx: CanvasRenderingContext2D, width: number, height: number, audioData: Uint8Array | null) => {
    const particles = particlesRef.current
    const time = timeRef.current
    
    // Spawn new particles based on audio
    if (audioData && isPlaying) {
      const avgVolume = audioData.reduce((a, b) => a + b, 0) / audioData.length
      if (avgVolume > 50 && Math.random() < mood.energy * 0.3) {
        particles.push({
          x: width / 2 + (Math.random() - 0.5) * width * 0.5,
          y: height / 2 + (Math.random() - 0.5) * height * 0.5,
          vx: (Math.random() - 0.5) * 2,
          vy: (Math.random() - 0.5) * 2,
          size: 2 + Math.random() * 8 * mood.complexity,
          hue: parseInt(palette.primary.slice(1), 16) % 360,
          life: 1,
          maxLife: 100 + Math.random() * 100
        })
      }
    }
    
    // Update and draw particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.x += p.vx
      p.y += p.vy
      p.life -= 1 / p.maxLife
      
      // Organic movement
      p.vx += Math.sin(time * 0.01 + i) * 0.1
      p.vy += Math.cos(time * 0.01 + i) * 0.1
      
      if (p.life <= 0) {
        particles.splice(i, 1)
        continue
      }
      
      // Draw particle with glow
      const alpha = p.life * 0.8
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2)
      ctx.fillStyle = `hsla(${p.hue + time}, 70%, 60%, ${alpha})`
      ctx.fill()
      
      // Glow effect
      ctx.shadowBlur = 20 * p.life
      ctx.shadowColor = palette.primary
      ctx.fill()
      ctx.shadowBlur = 0
    }
  }

  // Main visualizer loop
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
    
    const draw = () => {
      animationId = requestAnimationFrame(draw)
      timeRef.current += 1
      
      const width = canvas.width
      const height = canvas.height
      
      // Gradient background
      const gradient = ctx.createRadialGradient(
        width / 2, height / 2, 0,
        width / 2, height / 2, Math.max(width, height)
      )
      gradient.addColorStop(0, palette.bg)
      gradient.addColorStop(1, palette.accent)
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, width, height)
      
      // Get audio data
      let audioData: any = null
      if (analyserRef.current && isPlaying) {
        audioData = new Uint8Array(analyserRef.current.frequencyBinCount)
        analyserRef.current.getByteFrequencyData(audioData)
      }
      
      // Draw organic wave
      ctx.beginPath()
      ctx.strokeStyle = palette.primary
      ctx.lineWidth = 3
      ctx.globalAlpha = 0.6
      
      for (let x = 0; x < width; x += 5) {
        const normalizedX = x / width
        const time = timeRef.current * 0.02
        
        let y = height / 2
        y += Math.sin(normalizedX * Math.PI * 4 + time) * 50 * mood.energy
        y += Math.sin(normalizedX * Math.PI * 8 + time * 1.5) * 30 * mood.complexity
        
        if (audioData) {
          const audioIndex = Math.floor(normalizedX * audioData.length)
          y += (audioData[audioIndex] / 255 - 0.5) * 100 * mood.energy
        }
        
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      
      ctx.stroke()
      ctx.globalAlpha = 1
      
      // Update particles
      updateParticles(ctx, width, height, audioData)
    }
    
    draw()
    
    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', resize)
    }
  }, [mood, isPlaying, palette])

  // Keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        togglePlay()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [togglePlay])

  return (
    <div 
      className="relative w-screen h-screen overflow-hidden"
      style={{ background: palette.bg }}
      onMouseMove={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
    >
      {/* Full-screen canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
      />
      
      {/* Center play button */}
      <button
        onClick={togglePlay}
        className={`
          absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2
          w-32 h-32 rounded-full transition-all duration-500
          flex items-center justify-center
          ${isPlaying 
            ? 'bg-white/10 scale-90' 
            : 'bg-white/20 scale-100 hover:scale-110'
          }
          backdrop-blur-sm border border-white/20
        `}
      >
        <span className="text-6xl text-white/80">
          {isPlaying ? '⏸' : '▶'}
        </span>
      </button>
      
      {/* Floating controls - appear on hover */}
      <div 
        className={`
          absolute bottom-8 left-1/2 transform -translate-x-1/2
          transition-all duration-500
          ${showControls ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}
        `}
      >
        <div className="bg-black/40 backdrop-blur-xl rounded-3xl p-6 border border-white/10">
          {/* Mood selector */}
          <div className="flex gap-2 mb-6">
            {Object.keys(PALETTES).map((color) => (
              <button
                key={color}
                onClick={() => setMood({ ...mood, color: color as keyof typeof PALETTES })}
                className={`
                  w-10 h-10 rounded-full transition-all
                  ${mood.color === color ? 'scale-110 ring-2 ring-white' : 'opacity-60 hover:opacity-100'}
                `}
                style={{ background: PALETTES[color as keyof typeof PALETTES].primary }}
              />
            ))}
          </div>
          
          {/* Three organic sliders */}
          <div className="space-y-4 w-64">
            <div>
              <label className="text-white/60 text-xs uppercase tracking-wider">Energy</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={mood.energy}
                onChange={(e) => setMood({ ...mood, energy: parseFloat(e.target.value) })}
                className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer"
                style={{ accentColor: palette.primary }}
              />
            </div>
            
            <div>
              <label className="text-white/60 text-xs uppercase tracking-wider">Complexity</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={mood.complexity}
                onChange={(e) => setMood({ ...mood, complexity: parseFloat(e.target.value) })}
                className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer"
                style={{ accentColor: palette.secondary }}
              />
            </div>
            
            <div>
              <label className="text-white/60 text-xs uppercase tracking-wider">Space</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={mood.space}
                onChange={(e) => setMood({ ...mood, space: parseFloat(e.target.value) })}
                className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer"
                style={{ accentColor: palette.accent }}
              />
            </div>
          </div>
        </div>
      </div>
      
      {/* Title - subtle */}
      <div className="absolute top-8 left-8 text-white/40">
        <h1 className="text-2xl font-light tracking-widest">SONYA</h1>
        <p className="text-xs opacity-60">Press SPACE to {isPlaying ? 'pause' : 'play'}</p>
      </div>
    </div>
  )
}

export default App
