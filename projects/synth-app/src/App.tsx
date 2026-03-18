import { useState, useEffect, useRef, useCallback } from 'react'
import './App.css'

// Harmonic ratios for pleasing intervals
const HARMONIC_RATIOS = [1, 1.125, 1.25, 1.333, 1.5, 1.667, 1.875, 2, 2.25, 2.5, 2.667, 3, 3.5, 4, 4.5, 5]

// Base frequencies for C4 octave (Middle C = 261.63Hz)
const ROOT_NOTES: { [key: string]: number } = {
  'C': 261.63, 'C#': 277.18, 'D': 293.66, 'D#': 311.13,
  'E': 329.63, 'F': 349.23, 'F#': 369.99, 'G': 392.00,
  'G#': 415.30, 'A': 440.00, 'A#': 466.16, 'B': 493.88,
}

// Add scales/modes
const SCALES: { [key: string]: number[] } = {
  'Drone': [1, 2, 3, 4, 5],
  'Major': [1, 1.25, 1.5, 1.875, 2],
  'Minor': [1, 1.2, 1.5, 1.8, 2],
  'Pentatonic': [1, 1.125, 1.25, 1.5, 1.667],
  'Octaves': [1, 2, 4],
}

interface Voice {
  id: number
  osc1: OscillatorNode
  osc2: OscillatorNode | null
  gain: GainNode
  panner: StereoPannerNode
  baseFreq: number
  currentFreq: number
  targetFreq: number
  driftSpeed: number
  lfo: OscillatorNode | null
  lfoGain: GainNode | null
  filterLfo: OscillatorNode | null
  filterLfoGain: GainNode | null
  panLfo: OscillatorNode | null
  volumeLfo: OscillatorNode | null
  volumeLfoGain: GainNode | null
}

interface DroneParams {
  rootNote: string
  scale: string
  complexity: number
  morphSpeed: number
  spread: number
  density: number
  filterCutoff: number
  resonance: number
  masterVolume: number
  detune: number // cents
  subOctave: boolean // add -1 octave layer
  oscType: OscillatorType
  reverbAmount: number
  visualizerMode: 'waveform' | 'spectrum'
}

function App() {
  const audioContextRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const filterNodeRef = useRef<BiquadFilterNode | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const reverbNodeRef = useRef<ConvolverNode | null>(null)
  const reverbGainRef = useRef<GainNode | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const voicesRef = useRef<Voice[]>([])
  const voiceIdCounter = useRef(0)
  const animationRef = useRef<number>()
  
  const [isPlaying, setIsPlaying] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [activeVoices, setActiveVoices] = useState(0)
  
  const [params, setParams] = useState<DroneParams>({
    rootNote: 'C',
    scale: 'Pentatonic',
    complexity: 5,
    morphSpeed: 0.02,
    spread: 0.8,
    density: 0.7,
    filterCutoff: 3000,
    resonance: 1,
    masterVolume: 0.5,
    detune: 10,
    subOctave: false,
    oscType: 'sine',
    reverbAmount: 0.3,
    visualizerMode: 'spectrum',
  })
  
  const [isMorphing, setIsMorphing] = useState(true)
  const [currentChord, setCurrentChord] = useState('')
  const [autoEvolve, setAutoEvolve] = useState(false)

  // Create reverb impulse response
  const createReverbImpulse = useCallback((ctx: AudioContext, duration: number = 2.0, decay: number = 2.0) => {
    const sampleRate = ctx.sampleRate
    const length = sampleRate * duration
    const impulse = ctx.createBuffer(2, length, sampleRate)
    
    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel)
      for (let i = 0; i < length; i++) {
        const n = i / length
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - n, decay)
      }
    }
    return impulse
  }, [])

  // Initialize audio
  const initAudio = useCallback(async () => {
    if (audioContextRef.current) {
      // Already initialized, just resume if suspended
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume()
      }
      return
    }
    
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    audioContextRef.current = ctx
    
    const masterGain = ctx.createGain()
    masterGain.gain.value = params.masterVolume
    
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = params.filterCutoff
    filter.Q.value = params.resonance
    
    // Create reverb
    const reverb = ctx.createConvolver()
    reverb.buffer = createReverbImpulse(ctx, 3.0, 3.0)
    
    const reverbGain = ctx.createGain()
    reverbGain.gain.value = params.reverbAmount
    
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    
    // Chain: filter -> master -> analyser -> destination
    //         |-> reverbGain -> reverb ->|
    filter.connect(masterGain)
    filter.connect(reverbGain)
    reverbGain.connect(reverb)
    reverb.connect(masterGain)
    masterGain.connect(analyser)
    analyser.connect(ctx.destination)
    
    masterGainRef.current = masterGain
    filterNodeRef.current = filter
    reverbNodeRef.current = reverb
    reverbGainRef.current = reverbGain
    analyserRef.current = analyser
    
    setIsInitialized(true)
    console.log('Audio initialized successfully')
  }, [params, createReverbImpulse])

  // Create a voice with rich texture
  const createVoice = useCallback((baseFreq: number, pan: number): Voice | null => {
    const ctx = audioContextRef.current
    const filter = filterNodeRef.current
    
    if (!ctx || !filter) {
      console.error('Audio context or filter not ready')
      return null
    }
    
    const id = voiceIdCounter.current++
    
    // Main oscillator
    const osc1 = ctx.createOscillator()
    osc1.type = params.oscType
    osc1.frequency.value = baseFreq
    
    // Detuned oscillator for thickness
    const osc2 = ctx.createOscillator()
    osc2.type = params.oscType === 'sine' ? 'triangle' : 'sine'
    osc2.frequency.value = baseFreq
    osc2.detune.value = params.detune
    
    // LFO for subtle vibrato (pitch wobble)
    const lfo = ctx.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = 0.1 + Math.random() * 0.5 // 0.1-0.6 Hz
    
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 1.5 + Math.random() // +/- 1.5-2.5 Hz vibrato
    
    // Volume LFO for breathing/pulsing effect
    const volumeLfo = ctx.createOscillator()
    volumeLfo.type = Math.random() > 0.5 ? 'sine' : 'triangle'
    volumeLfo.frequency.value = 0.05 + Math.random() * 0.15 // Very slow: 0.05-0.2 Hz (5-20 second cycles)
    
    const volumeLfoGain = ctx.createGain()
    volumeLfoGain.gain.value = 0.03 + Math.random() * 0.04 // Subtle volume modulation
    
    // Pan LFO for stereo movement
    const panLfo = ctx.createOscillator()
    panLfo.type = 'sine'
    panLfo.frequency.value = 0.02 + Math.random() * 0.08 // Very slow panning: 0.02-0.1 Hz
    
    // Main gain
    const gain = ctx.createGain()
    gain.gain.value = 0.08
    
    // Panner
    const panner = ctx.createStereoPanner()
    panner.pan.value = pan
    
    // Connect LFOs
    lfo.connect(lfoGain)
    lfoGain.connect(osc1.frequency)
    lfoGain.connect(osc2.frequency)
    
    volumeLfo.connect(volumeLfoGain)
    volumeLfoGain.connect(gain.gain)
    
    panLfo.connect(panner.pan)
    
    // Connect oscillators to gain
    osc1.connect(gain)
    osc2.connect(gain)
    
    // Connect to panner then filter
    gain.connect(panner)
    panner.connect(filter)
    
    // Start everything
    try {
      osc1.start()
      osc2.start()
      lfo.start()
      volumeLfo.start()
      panLfo.start()
      console.log(`Started organic voice ${id} at ${baseFreq}Hz`)
    } catch (e) {
      console.error('Failed to start oscillators:', e)
      return null
    }
    
    return {
      id,
      osc1,
      osc2,
      gain,
      panner,
      baseFreq,
      currentFreq: baseFreq,
      targetFreq: baseFreq,
      driftSpeed: 0.001 + Math.random() * 0.005,
      lfo,
      lfoGain,
      filterLfo: null,
      filterLfoGain: null,
      panLfo,
      volumeLfo,
      volumeLfoGain,
    }
  }, [params.detune, params.oscType])

  // Generate chord from root note using selected scale
  const generateChord = useCallback(() => {
    const rootFreq = ROOT_NOTES[params.rootNote]
    const voices: Voice[] = []
    
    // Get ratios from selected scale
    const scaleRatios = SCALES[params.scale] || SCALES['Pentatonic']
    
    // Select ratios from scale (with some randomness)
    const selectedRatios: number[] = []
    const numVoices = Math.min(params.complexity, scaleRatios.length)
    
    while (selectedRatios.length < numVoices) {
      const ratio = scaleRatios[Math.floor(Math.random() * scaleRatios.length)]
      if (!selectedRatios.includes(ratio)) {
        selectedRatios.push(ratio)
      }
    }
    selectedRatios.sort((a, b) => a - b)
    
    // Create voices
    selectedRatios.forEach((ratio, i) => {
      const freq = rootFreq * ratio
      const pan = (i / (numVoices - 1) - 0.5) * 2 * params.spread
      const voice = createVoice(freq, pan)
      if (voice) {
        voices.push(voice)
      }
    })
    
    // Add sub-octave layer if enabled
    if (params.subOctave) {
      const subFreq = rootFreq * 0.5
      const subVoice = createVoice(subFreq, 0)
      if (subVoice) {
        subVoice.gain.gain.value = 0.12 // Slightly louder for bass
        voices.push(subVoice)
      }
    }
    
    // Update display
    const chordName = `${params.rootNote} ${params.scale} +${selectedRatios.length} voices`
    setCurrentChord(chordName)
    
    return { voices }
  }, [params, createVoice])

  // Start drone
  const startDrone = useCallback(async () => {
    // Initialize if needed
    if (!audioContextRef.current) {
      await initAudio()
    }
    
    const ctx = audioContextRef.current
    if (!ctx) {
      console.error('Failed to initialize audio context')
      return
    }
    
    if (ctx.state === 'suspended') {
      await ctx.resume()
    }
    
    // Clear existing voices
    voicesRef.current.forEach(v => {
      try { 
        v.osc1.stop()
        if (v.osc2) v.osc2.stop()
        if (v.lfo) v.lfo.stop()
        v.gain.disconnect()
        v.panner.disconnect()
      } catch (e) {}
    })
    voicesRef.current = []
    
    // Create new voices
    const { voices } = generateChord()
    voicesRef.current = voices
    setActiveVoices(voices.length)
    
    setIsPlaying(true)
    setIsMorphing(true)
    
    console.log(`Started drone with ${voices.length} voices`)
  }, [initAudio, generateChord])

  // Stop drone
  const stopDrone = useCallback(() => {
    voicesRef.current.forEach(v => {
      // Smooth fade out
      const now = audioContextRef.current?.currentTime || 0
      v.gain.gain.setTargetAtTime(0, now, 0.5)
      setTimeout(() => {
        try { 
          v.osc1.stop()
          if (v.osc2) v.osc2.stop()
          if (v.lfo) v.lfo.stop()
          if (v.volumeLfo) v.volumeLfo.stop()
          if (v.panLfo) v.panLfo.stop()
          v.gain.disconnect()
          v.panner.disconnect()
        } catch (e) {}
      }, 1000)
    })
    
    setIsPlaying(false)
    setAutoEvolve(false)
    setTimeout(() => {
      voicesRef.current = []
      setActiveVoices(0)
    }, 1100)
  }, [])

  // Regenerate chord
  const regenerateChord = useCallback(() => {
    if (!isPlaying || !audioContextRef.current || !filterNodeRef.current) return
    
    // Crossfade to new chord
    const oldVoices = [...voicesRef.current]
    const { voices: newVoices } = generateChord()
    
    if (newVoices.length === 0) return
    
    // Fade out old
    const now = audioContextRef.current.currentTime
    oldVoices.forEach(v => {
      try {
        v.gain.gain.setTargetAtTime(0, now, 1)
      } catch (e) {}
      setTimeout(() => {
        try { 
          v.osc1.stop(); 
          if (v.osc2) v.osc2.stop();
          if (v.lfo) v.lfo.stop();
          if (v.volumeLfo) v.volumeLfo.stop();
          if (v.panLfo) v.panLfo.stop();
          v.gain.disconnect(); 
          v.panner.disconnect();
        } catch (e) {}
      }, 1500)
    })
    
    // Fade in new
    newVoices.forEach(v => {
      try {
        v.gain.gain.setValueAtTime(0, now)
        v.gain.gain.setTargetAtTime(0.05, now, 1.5)
      } catch (e) {}
    })
    
    voicesRef.current = newVoices
    setActiveVoices(newVoices.length)
  }, [isPlaying, generateChord])

  // Morph frequencies
  const morph = useCallback(() => {
    if (!isPlaying || !isMorphing) return
    
    const now = audioContextRef.current?.currentTime || 0
    
    voicesRef.current.forEach(voice => {
      // Randomly drift frequency
      if (Math.random() < 0.02) {
        const driftAmount = voice.baseFreq * (Math.random() - 0.5) * 0.1
        voice.targetFreq = voice.baseFreq + driftAmount
      }
      
      // Smoothly interpolate
      const diff = voice.targetFreq - voice.currentFreq
      voice.currentFreq += diff * params.morphSpeed
      
      voice.osc1.frequency.setTargetAtTime(voice.currentFreq, now, 0.1)
      if (voice.osc2) {
        voice.osc2.frequency.setTargetAtTime(voice.currentFreq, now, 0.1)
      }
    })
    
    animationRef.current = requestAnimationFrame(morph)
  }, [isPlaying, isMorphing, params.morphSpeed])

  // Start morphing
  useEffect(() => {
    if (isPlaying && isMorphing) {
      animationRef.current = requestAnimationFrame(morph)
    }
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
    }
  }, [isPlaying, isMorphing, morph])

  // Visualizer - Spectrum or Waveform
  useEffect(() => {
    if (!analyserRef.current || !canvasRef.current || !isInitialized) return
    
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    const analyser = analyserRef.current
    let animationId: number
    
    // Set canvas size
    const resizeCanvas = () => {
      canvas.width = canvas.clientWidth || 800
      canvas.height = canvas.clientHeight || 200
    }
    resizeCanvas()
    
    const draw = () => {
      animationId = requestAnimationFrame(draw)
      
      // Clear with fade
      ctx.fillStyle = 'rgba(15, 23, 42, 0.3)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      
      if (params.visualizerMode === 'spectrum') {
        // Spectrum analyzer mode
        analyser.fftSize = 256
        const bufferLength = analyser.frequencyBinCount
        const dataArray = new Uint8Array(bufferLength)
        analyser.getByteFrequencyData(dataArray)
        
        const barWidth = (canvas.width / bufferLength) * 2.5
        let x = 0
        
        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * canvas.height * 0.8
          
          // Gradient from purple to cyan
          const hue = 260 + (i / bufferLength) * 60
          ctx.fillStyle = `hsla(${hue}, 80%, 60%, 0.8)`
          
          // Draw bar with rounded top
          ctx.fillRect(x, canvas.height - barHeight, barWidth - 1, barHeight)
          
          // Add glow
          ctx.shadowBlur = 15
          ctx.shadowColor = `hsla(${hue}, 80%, 60%, 0.5)`
          ctx.fillRect(x, canvas.height - barHeight, barWidth - 1, barHeight)
          ctx.shadowBlur = 0
          
          x += barWidth
        }
      } else {
        // Waveform mode
        analyser.fftSize = 2048
        const bufferLength = analyser.frequencyBinCount
        const dataArray = new Uint8Array(bufferLength)
        analyser.getByteTimeDomainData(dataArray)
        
        // Draw center line
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.3)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(0, canvas.height / 2)
        ctx.lineTo(canvas.width, canvas.height / 2)
        ctx.stroke()
        
        // Draw waveform
        ctx.lineWidth = 2
        ctx.strokeStyle = '#8b5cf6'
        ctx.beginPath()
        
        const sliceWidth = canvas.width / bufferLength
        let x = 0
        
        for (let i = 0; i < bufferLength; i++) {
          const v = (dataArray[i] - 128) / 128.0
          const y = (canvas.height / 2) + (v * canvas.height * 0.4)
          
          if (i === 0) {
            ctx.moveTo(x, y)
          } else {
            ctx.lineTo(x, y)
          }
          
          x += sliceWidth
        }
        
        ctx.stroke()
        
        // Add glow effect
        ctx.shadowBlur = 10
        ctx.shadowColor = '#8b5cf6'
        ctx.stroke()
        ctx.shadowBlur = 0
      }
    }
    
    draw()
    
    return () => {
      if (animationId) cancelAnimationFrame(animationId)
    }
  }, [params.visualizerMode, isInitialized])

  // Update audio params in real-time
  useEffect(() => {
    if (!audioContextRef.current) return
    
    const now = audioContextRef.current.currentTime
    
    if (masterGainRef.current) {
      masterGainRef.current.gain.setTargetAtTime(params.masterVolume, now, 0.1)
    }
    if (filterNodeRef.current) {
      filterNodeRef.current.frequency.setTargetAtTime(params.filterCutoff, now, 0.1)
      filterNodeRef.current.Q.setTargetAtTime(params.resonance, now, 0.1)
    }
    if (reverbGainRef.current) {
      reverbGainRef.current.gain.setTargetAtTime(params.reverbAmount, now, 0.1)
    }
  }, [params.masterVolume, params.filterCutoff, params.resonance, params.reverbAmount])

  // Regenerate when root note changes
  const prevRootNoteRef = useRef(params.rootNote)
  useEffect(() => {
    if (prevRootNoteRef.current !== params.rootNote && isPlaying) {
      prevRootNoteRef.current = params.rootNote
      regenerateChord()
    }
  }, [params.rootNote, isPlaying, regenerateChord])

  // Regenerate when scale changes
  const prevScaleRef = useRef(params.scale)
  useEffect(() => {
    if (prevScaleRef.current !== params.scale && isPlaying) {
      prevScaleRef.current = params.scale
      regenerateChord()
    }
  }, [params.scale, isPlaying, regenerateChord])

  // Regenerate when oscillator type changes
  const prevOscTypeRef = useRef(params.oscType)
  useEffect(() => {
    if (prevOscTypeRef.current !== params.oscType && isPlaying) {
      prevOscTypeRef.current = params.oscType
      regenerateChord()
    }
  }, [params.oscType, isPlaying, regenerateChord])

  // Keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault()
        isPlaying ? stopDrone() : startDrone()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isPlaying, startDrone, stopDrone])

  // Auto-evolve: periodically regenerate chord
  useEffect(() => {
    if (!isPlaying || !autoEvolve) return
    
    const interval = setInterval(() => {
      regenerateChord()
    }, 8000 + Math.random() * 7000) // 8-15 seconds
    
    return () => clearInterval(interval)
  }, [isPlaying, autoEvolve, regenerateChord])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">Drone Generator</h1>
          <p className="text-slate-400">Evolving ambient textures · Press SPACE to {isPlaying ? 'stop' : 'start'}</p>
          <div className="mt-4 flex justify-center gap-3">
            {!isInitialized ? (
              <button
                onClick={() => initAudio()}
                className="px-8 py-4 bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-semibold rounded-xl hover:from-violet-400 hover:to-fuchsia-400 transition-all shadow-lg shadow-violet-500/25"
              >
                Initialize Audio
              </button>
            ) : (
              <>
                <button
                  onClick={isPlaying ? stopDrone : startDrone}
                  className={`
                    px-10 py-4 rounded-xl font-semibold text-lg transition-all transform hover:scale-105
                    ${isPlaying 
                      ? 'bg-red-500 hover:bg-red-400 text-white shadow-lg shadow-red-500/25' 
                      : 'bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-400 hover:to-fuchsia-400 text-white shadow-lg shadow-violet-500/25'
                    }
                  `}
                >
                  {isPlaying ? '⏹ Stop Drone' : '▶ Start Drone'}
                </button>
                
                {isPlaying && (
                  <button
                    onClick={regenerateChord}
                    className="px-6 py-4 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors"
                  >
                    🔄 New Chord
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Visualizer */}
        {isInitialized && (
          <div className="mb-8 bg-slate-800/50 rounded-2xl overflow-hidden border border-slate-700/50">
            <canvas 
              ref={canvasRef} 
              width={800} 
              height={200}
              className="w-full"
            />
          </div>
        )}

        {/* Status */}
        {isPlaying && (
          <div className="mb-6 text-center">
            <div className="inline-flex items-center gap-4 px-6 py-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
              <span className="text-slate-400">Voices:</span>
              <span className="text-violet-400 font-mono text-xl">{activeVoices}</span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">Current:</span>
              <span className="text-fuchsia-400 font-mono text-xl">{currentChord}</span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">Morph:</span>
              <button
                onClick={() => setIsMorphing(!isMorphing)}
                className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                  isMorphing ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-400'
                }`}
              >
                {isMorphing ? 'ON' : 'OFF'}
              </button>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">Auto:</span>
              <button
                onClick={() => setAutoEvolve(!autoEvolve)}
                className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                  autoEvolve ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-700 text-slate-400'
                }`}
              >
                {autoEvolve ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-slate-700/50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Left Column */}
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Root Note</label>
                <div className="grid grid-cols-6 gap-2">
                  {Object.keys(ROOT_NOTES).map(note => (
                    <button
                      key={note}
                      onClick={() => setParams({ ...params, rootNote: note })}
                      className={`
                        py-2 rounded-lg text-sm font-medium transition-all
                        ${params.rootNote === note
                          ? 'bg-violet-500 text-white'
                          : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                        }
                      `}
                    >
                      {note}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Scale / Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  {Object.keys(SCALES).map(scale => (
                    <button
                      key={scale}
                      onClick={() => setParams({ ...params, scale })}
                      className={`
                        py-2 rounded-lg text-sm font-medium transition-all
                        ${params.scale === scale
                          ? 'bg-fuchsia-500 text-white'
                          : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                        }
                      `}
                    >
                      {scale}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
                  Complexity: {params.complexity} voices
                </label>
                <input
                  type="range"
                  min="1"
                  max="12"
                  step="1"
                  value={params.complexity}
                  onChange={(e) => setParams({ ...params, complexity: parseInt(e.target.value) })}
                  className="w-full accent-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
                  Morph Speed: {(params.morphSpeed * 100).toFixed(1)}%
                </label>
                <input
                  type="range"
                  min="0.001"
                  max="0.1"
                  step="0.001"
                  value={params.morphSpeed}
                  onChange={(e) => setParams({ ...params, morphSpeed: parseFloat(e.target.value) })}
                  className="w-full accent-fuchsia-500"
                />
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Oscillator Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['sine', 'triangle', 'sawtooth', 'square'] as OscillatorType[]).map(type => (
                    <button
                      key={type}
                      onClick={() => setParams({ ...params, oscType: type })}
                      className={`
                        py-2 rounded-lg text-sm font-medium transition-all capitalize
                        ${params.oscType === type
                          ? 'bg-cyan-500 text-white'
                          : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                        }
                      `}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
                  Stereo Spread: {Math.round(params.spread * 100)}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={params.spread}
                  onChange={(e) => setParams({ ...params, spread: parseFloat(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
                  Reverb: {Math.round(params.reverbAmount * 100)}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={params.reverbAmount}
                  onChange={(e) => setParams({ ...params, reverbAmount: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Filter Cutoff</label>
                  <input
                    type="range"
                    min="100"
                    max="5000"
                    step="50"
                    value={params.filterCutoff}
                    onChange={(e) => setParams({ ...params, filterCutoff: parseInt(e.target.value) })}
                    className="w-full accent-amber-500"
                  />
                  <span className="text-xs text-slate-500 mt-1 block">{params.filterCutoff}Hz</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Master Vol</label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={params.masterVolume}
                    onChange={(e) => setParams({ ...params, masterVolume: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                  <span className="text-xs text-slate-500 mt-1 block">{Math.round(params.masterVolume * 100)}%</span>
                </div>
              </div>

              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={params.subOctave}
                    onChange={(e) => setParams({ ...params, subOctave: e.target.checked })}
                    className="w-4 h-4 accent-violet-500"
                  />
                  <span className="text-sm text-slate-300">Sub Octave</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={params.visualizerMode === 'spectrum'}
                    onChange={(e) => setParams({ ...params, visualizerMode: e.target.checked ? 'spectrum' : 'waveform' })}
                    className="w-4 h-4 accent-fuchsia-500"
                  />
                  <span className="text-sm text-slate-300">Spectrum View</span>
                </label>
              </div>
            </div>
          </div>

          {/* Info */}
          <div className="mt-8 p-4 bg-slate-900/30 rounded-xl border border-slate-700/30">
            <p className="text-sm text-slate-400">
              <span className="text-violet-400">💡 Tips:</span> Higher complexity creates richer textures. 
              Morph speed controls how fast frequencies drift. Use stereo spread for immersive sound. 
              Click "New Chord" to crossfade to a new harmonic structure. Try different oscillator types 
              for varied timbres. Toggle Spectrum View for frequency visualization.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
