import { useState, useEffect, useRef, useCallback } from 'react'
import './App.css'

// Musical scales (frequencies in Hz)
const SCALES: { [key: string]: number[] } = {
  pentatonic: [261.63, 293.66, 329.63, 392.00, 440.00, 523.25],
  minor: [261.63, 293.66, 311.13, 349.23, 392.00, 415.30, 466.16, 523.25],
  major: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25],
  blues: [261.63, 311.13, 349.23, 369.99, 392.00, 466.16, 523.25],
  dorian: [261.63, 293.66, 311.13, 349.23, 392.00, 440.00, 466.16, 523.25],
  chromatic: [261.63, 277.18, 293.66, 311.13, 329.63, 349.23, 369.99, 392.00, 415.30, 440.00, 466.16, 493.88, 523.25],
}

const SCALE_NAMES: { [key: string]: string } = {
  pentatonic: 'Pentatonic',
  minor: 'Natural Minor',
  major: 'Major',
  blues: 'Blues',
  dorian: 'Dorian',
  chromatic: 'Chromatic',
}

const WAVEFORMS: OscillatorType[] = ['sine', 'triangle', 'sawtooth', 'square']

// Built-in pattern presets
const PATTERN_PRESETS: { [key: string]: boolean[] } = {
  'Four on Floor': [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
  'Offbeat': [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false],
  'Heartbeat': [true, false, false, true, false, false, true, false, false, true, false, false, true, false, false, true],
  'Build Up': [true, false, false, false, false, false, false, false, true, false, false, false, true, true, true, true],
  'Sparse': [true, false, false, false, false, true, false, false, false, false, true, false, false, false, false, true],
}

interface Track {
  id: number
  name: string
  color: string
  waveform: OscillatorType
  octave: number
  volume: number
  delay: number // 0-1 delay amount
  pattern: boolean[] // 16-step sequencer
  active: boolean
  solo: boolean
}

interface SoundscapeParams {
  bpm: number
  scale: string
  masterVolume: number
  filterCutoff: number
  filterResonance: number
  swing: number // 0-1 swing amount
}

const TRACK_COLORS = [
  'from-cyan-500 to-blue-500',
  'from-purple-500 to-pink-500',
  'from-emerald-500 to-teal-500',
  'from-orange-500 to-red-500',
]

function App() {
  const audioContextRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const filterNodeRef = useRef<BiquadFilterNode | null>(null)
  const delayNodeRef = useRef<DelayNode | null>(null)
  const delayFeedbackRef = useRef<GainNode | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const schedulerRef = useRef<number | null>(null)
  const nextNoteTimeRef = useRef(0)
  const stepCountRef = useRef(0)
  const activeVoicesRef = useRef<Map<number, { osc: OscillatorNode; gain: GainNode }>>(new Map())
  const voiceIdCounter = useRef(0)
  
  const [isPlaying, setIsPlaying] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [activeVoices, setActiveVoices] = useState(0)
  const [currentStep, setCurrentStep] = useState(0)
  const [selectedTrackId, setSelectedTrackId] = useState(1)
  const [showPresets, setShowPresets] = useState(false)
  
  const [params, setParams] = useState<SoundscapeParams>({
    bpm: 100,
    scale: 'pentatonic',
    masterVolume: 0.5,
    filterCutoff: 3000,
    filterResonance: 2,
    swing: 0,
  })
  
  const [tracks, setTracks] = useState<Track[]>([
    { 
      id: 1, 
      name: 'Melody', 
      color: TRACK_COLORS[0],
      waveform: 'triangle', 
      octave: 1, 
      volume: 0.7,
      delay: 0.2,
      pattern: [true, false, true, false, false, true, false, true, true, false, false, true, false, true, false, false],
      active: true,
      solo: false,
    },
    { 
      id: 2, 
      name: 'Bass', 
      color: TRACK_COLORS[1],
      waveform: 'sawtooth', 
      octave: -1, 
      volume: 0.8,
      delay: 0,
      pattern: [true, false, false, true, true, false, false, true, true, false, true, false, false, true, false, true],
      active: true,
      solo: false,
    },
    { 
      id: 3, 
      name: 'Harmony', 
      color: TRACK_COLORS[2],
      waveform: 'sine', 
      octave: 0, 
      volume: 0.5,
      delay: 0.3,
      pattern: [false, true, false, true, false, true, false, false, false, true, false, true, false, false, true, false],
      active: false,
      solo: false,
    },
    { 
      id: 4, 
      name: 'Accent', 
      color: TRACK_COLORS[3],
      waveform: 'square', 
      octave: 2, 
      volume: 0.3,
      delay: 0.1,
      pattern: [false, false, true, false, false, false, true, false, false, false, true, false, false, false, false, true],
      active: false,
      solo: false,
    },
  ])

  const selectedTrack = tracks.find(t => t.id === selectedTrackId) || tracks[0]
  
  // Check if any track is soloed
  const hasSolo = tracks.some(t => t.solo)

  // Initialize audio
  const initAudio = useCallback(() => {
    if (audioContextRef.current) return
    
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    audioContextRef.current = ctx
    
    // Master gain
    const masterGain = ctx.createGain()
    masterGain.gain.value = params.masterVolume
    
    // Filter
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = params.filterCutoff
    filter.Q.value = params.filterResonance
    
    // Delay effect
    const delay = ctx.createDelay(1.0)
    delay.delayTime.value = 0.3
    
    const delayFeedback = ctx.createGain()
    delayFeedback.gain.value = 0.3
    
    // Analyser for visualization
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    
    // Chain: filter -> delay -> master -> analyser -> destination
    filter.connect(delay)
    delay.connect(delayFeedback)
    delayFeedback.connect(delay)
    filter.connect(masterGain)
    delay.connect(masterGain)
    masterGain.connect(analyser)
    analyser.connect(ctx.destination)
    
    masterGainRef.current = masterGain
    filterNodeRef.current = filter
    delayNodeRef.current = delay
    delayFeedbackRef.current = delayFeedback
    analyserRef.current = analyser
    
    setIsInitialized(true)
  }, [params.masterVolume, params.filterCutoff, params.filterResonance])

  // Play a note
  const playNote = useCallback((freq: number, duration: number, waveform: OscillatorType, volume: number, delay: number) => {
    if (!audioContextRef.current || !filterNodeRef.current || !delayNodeRef.current) return
    
    const ctx = audioContextRef.current
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    
    osc.type = waveform
    osc.frequency.value = freq
    
    gain.gain.value = 0
    
    osc.connect(gain)
    gain.connect(filterNodeRef.current)
    
    // Add delay send
    if (delay > 0 && delayFeedbackRef.current) {
      const delayGain = ctx.createGain()
      delayGain.gain.value = delay * 0.5
      gain.connect(delayGain)
      delayGain.connect(delayNodeRef.current)
    }
    
    const now = ctx.currentTime
    const voiceId = voiceIdCounter.current++
    
    osc.start(now)
    
    // Envelope with swing timing
    const swingAmount = params.swing * 0.1
    const attackTime = 0.02 + swingAmount
    
    gain.gain.linearRampToValueAtTime(volume * 0.3, now + attackTime)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
    
    osc.stop(now + duration + 0.05)
    
    activeVoicesRef.current.set(voiceId, { osc, gain })
    setActiveVoices(activeVoicesRef.current.size)
    
    setTimeout(() => {
      try {
        osc.disconnect()
        gain.disconnect()
      } catch (e) {}
      activeVoicesRef.current.delete(voiceId)
      setActiveVoices(activeVoicesRef.current.size)
    }, (duration + 0.1) * 1000)
  }, [params.swing])

  // Get note frequency for a track at a step
  const getNoteForTrack = useCallback((track: Track, step: number) => {
    const scale = SCALES[params.scale]
    const noteIndex = (step + track.id * 3) % scale.length
    const baseFreq = scale[noteIndex]
    const octaveMultiplier = Math.pow(2, track.octave)
    return baseFreq * octaveMultiplier
  }, [params.scale])

  // Scheduler
  const schedule = useCallback(() => {
    if (!audioContextRef.current || !isPlaying) return
    
    const ctx = audioContextRef.current
    const baseStepDuration = 60 / params.bpm / 4 // 16th notes
    
    while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
      const step = stepCountRef.current % 16
      setCurrentStep(step)
      
      // Apply swing to odd steps
      const isOddStep = step % 2 === 1
      const swingAmount = isOddStep ? params.swing * baseStepDuration * 0.5 : 0
      
      // Play active tracks (respecting solo)
      tracks.forEach(track => {
        if (!track.active) return
        if (hasSolo && !track.solo) return
        
        if (track.pattern[step]) {
          const freq = getNoteForTrack(track, step)
          const duration = baseStepDuration * 2
          playNote(freq, duration, track.waveform, track.volume, track.delay)
        }
      })
      
      nextNoteTimeRef.current += baseStepDuration + swingAmount
      stepCountRef.current++
    }
    
    schedulerRef.current = requestAnimationFrame(schedule)
  }, [isPlaying, params.bpm, params.swing, tracks, hasSolo, playNote, getNoteForTrack])

  // Visualization loop
  useEffect(() => {
    if (!analyserRef.current || !canvasRef.current) return
    
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    const analyser = analyserRef.current
    const bufferLength = analyser.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)
    
    const draw = () => {
      requestAnimationFrame(draw)
      
      analyser.getByteFrequencyData(dataArray)
      
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      
      const barWidth = (canvas.width / bufferLength) * 2.5
      let barHeight
      let x = 0
      
      for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i] / 2
        
        const gradient = ctx.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height)
        gradient.addColorStop(0, `hsl(${180 + i}, 70%, 60%)`)
        gradient.addColorStop(1, `hsl(${200 + i}, 70%, 40%)`)
        
        ctx.fillStyle = gradient
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight)
        
        x += barWidth + 1
      }
    }
    
    draw()
  }, [isInitialized])

  // Start/stop
  const togglePlayback = useCallback(() => {
    if (!audioContextRef.current) {
      initAudio()
      return
    }
    
    if (isPlaying) {
      setIsPlaying(false)
      if (schedulerRef.current) cancelAnimationFrame(schedulerRef.current)
      activeVoicesRef.current.forEach(({ osc, gain }) => {
        try { osc.stop(); gain.disconnect() } catch (e) {}
      })
      activeVoicesRef.current.clear()
      setActiveVoices(0)
    } else {
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume()
      }
      nextNoteTimeRef.current = audioContextRef.current.currentTime
      setIsPlaying(true)
    }
  }, [isPlaying, initAudio])

  // Keyboard shortcut (space to play/pause)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault()
        togglePlayback()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [togglePlayback])

  // Update scheduler
  useEffect(() => {
    if (isPlaying) {
      schedulerRef.current = requestAnimationFrame(schedule)
    }
    return () => {
      if (schedulerRef.current) cancelAnimationFrame(schedulerRef.current)
    }
  }, [isPlaying, schedule])

  // Update audio params
  useEffect(() => {
    if (masterGainRef.current && audioContextRef.current) {
      masterGainRef.current.gain.setTargetAtTime(params.masterVolume, audioContextRef.current.currentTime, 0.1)
    }
    if (filterNodeRef.current && audioContextRef.current) {
      filterNodeRef.current.frequency.setTargetAtTime(params.filterCutoff, audioContextRef.current.currentTime, 0.1)
      filterNodeRef.current.Q.setTargetAtTime(params.filterResonance, audioContextRef.current.currentTime, 0.1)
    }
  }, [params.masterVolume, params.filterCutoff, params.filterResonance])

  // Toggle step
  const toggleStep = (trackId: number, stepIndex: number) => {
    setTracks(prev => prev.map(track => {
      if (track.id !== trackId) return track
      const newPattern = [...track.pattern]
      newPattern[stepIndex] = !newPattern[stepIndex]
      return { ...track, pattern: newPattern }
    }))
  }

  // Clear pattern
  const clearPattern = (trackId: number) => {
    setTracks(prev => prev.map(track => 
      track.id === trackId ? { ...track, pattern: new Array(16).fill(false) } : track
    ))
  }

  // Randomize pattern
  const randomizePattern = (trackId: number) => {
    setTracks(prev => prev.map(track => {
      if (track.id !== trackId) return track
      return { 
        ...track, 
        pattern: new Array(16).fill(false).map(() => Math.random() > 0.6)
      }
    }))
  }

  // Load preset
  const loadPreset = (presetName: string) => {
    const preset = PATTERN_PRESETS[presetName]
    if (!preset) return
    setTracks(prev => prev.map(track => 
      track.id === selectedTrackId ? { ...track, pattern: [...preset] } : track
    ))
    setShowPresets(false)
  }

  // Toggle solo
  const toggleSolo = (trackId: number) => {
    setTracks(prev => prev.map(track => 
      track.id === trackId ? { ...track, solo: !track.solo } : track
    ))
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-center justify-between mb-6 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Soundscape Generator</h1>
            <p className="text-slate-400 text-sm">Generative ambient music sequencer · Press SPACE to play/pause</p>
          </div>
          
          <div className="flex items-center gap-4">
            {!isInitialized ? (
              <button
                onClick={initAudio}
                className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold rounded-xl hover:from-cyan-400 hover:to-blue-400 transition-all shadow-lg shadow-cyan-500/25"
              >
                Initialize Audio
              </button>
            ) : (
              <>
                <span className="px-3 py-2 bg-slate-800 rounded-lg text-slate-400 text-sm">
                  Voices: {activeVoices}
                </span>
                <button
                  onClick={togglePlayback}
                  className={`
                    px-8 py-3 rounded-xl font-semibold transition-all transform hover:scale-105
                    ${isPlaying 
                      ? 'bg-red-500 hover:bg-red-400 text-white shadow-lg shadow-red-500/25' 
                      : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white shadow-lg shadow-cyan-500/25'
                    }
                  `}
                >
                  {isPlaying ? '⏹ Stop' : '▶ Play'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Visualizer */}
        {isInitialized && (
          <div className="mb-6 bg-slate-800/50 rounded-2xl overflow-hidden border border-slate-700/50">
            <canvas 
              ref={canvasRef} 
              width={800} 
              height={100}
              className="w-full h-24"
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Track List & Sequencer */}
          <div className="lg:col-span-2 space-y-4">
            
            {/* Global Controls */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-slate-700/50">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Tempo</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="40"
                      max="200"
                      value={params.bpm}
                      onChange={(e) => setParams({ ...params, bpm: parseInt(e.target.value) || 100 })}
                      className="w-20 bg-slate-900 text-white rounded-lg px-3 py-2 border border-slate-600 text-center"
                    />
                    <span className="text-slate-500 text-sm">BPM</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Scale</label>
                  <select
                    value={params.scale}
                    onChange={(e) => setParams({ ...params, scale: e.target.value })}
                    className="w-full bg-slate-900 text-white rounded-lg px-3 py-2 border border-slate-600"
                  >
                    {Object.keys(SCALES).map(scale => (
                      <option key={scale} value={scale}>{SCALE_NAMES[scale]}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Swing</label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={params.swing}
                    onChange={(e) => setParams({ ...params, swing: parseFloat(e.target.value) })}
                    className="w-full accent-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Filter</label>
                  <input
                    type="range"
                    min="200"
                    max="8000"
                    value={params.filterCutoff}
                    onChange={(e) => setParams({ ...params, filterCutoff: parseInt(e.target.value) })}
                    className="w-full accent-cyan-500"
                  />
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
                </div>
              </div>
            </div>

            {/* Tracks */}
            <div className="space-y-3">
              {tracks.map((track) => (
                <div 
                  key={track.id}
                  onClick={() => setSelectedTrackId(track.id)}
                  className={`
                    bg-slate-800/50 backdrop-blur-sm rounded-2xl p-4 shadow-xl border-2 cursor-pointer transition-all
                    ${selectedTrackId === track.id 
                      ? 'border-cyan-500 shadow-cyan-500/20' 
                      : 'border-slate-700/50 hover:border-slate-600'
                    }
                    ${(!track.active || (hasSolo && !track.solo)) && 'opacity-50'
                    }
                  `}
                >
                  <div className="flex items-center gap-3 mb-3">
                    {/* Track Toggle */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setTracks(prev => prev.map(t => 
                          t.id === track.id ? { ...t, active: !t.active } : t
                        ))
                      }}
                      className={`w-10 h-10 rounded-xl font-bold text-lg transition-all ${
                        track.active 
                          ? `bg-gradient-to-r ${track.color} text-white shadow-lg` 
                          : 'bg-slate-700 text-slate-500'
                      }`}
                    >
                      {track.id}
                    </button>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-white font-semibold">{track.name}</span>
                        <span className="text-xs text-slate-500">
                          {track.waveform} · Oct {track.octave > 0 ? '+' : ''}{track.octave}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="h-1.5 flex-1 bg-slate-700 rounded-full overflow-hidden">
                          <div 
                            className={`h-full bg-gradient-to-r ${track.color} transition-all`}
                            style={{ width: `${track.volume * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    
                    {/* Mute/Solo */}
                    <div className="flex gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleSolo(track.id) }}
                        className={`px-2 py-1 rounded text-xs font-bold transition-colors ${
                          track.solo 
                            ? 'bg-yellow-500 text-yellow-900' 
                            : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                        }`}
                      >
                        S
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); randomizePattern(track.id) }}
                        className="px-2 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded text-xs transition-colors"
                        title="Randomize"
                      >
                        🎲
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); clearPattern(track.id) }}
                        className="px-2 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded text-xs transition-colors"
                        title="Clear"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                  
                  {/* Sequencer Grid */}
                  <div className="flex gap-1">
                    {track.pattern.map((isActive, stepIndex) => (
                      <button
                        key={stepIndex}
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleStep(track.id, stepIndex)
                        }}
                        className={`
                          flex-1 h-10 rounded transition-all
                          ${isActive 
                            ? `bg-gradient-to-b ${track.color} shadow-lg` 
                            : 'bg-slate-700 hover:bg-slate-600'
                          }
                          ${currentStep === stepIndex && isPlaying 
                            ? 'ring-2 ring-white ring-opacity-80' 
                            : ''
                          }
                          ${stepIndex % 4 === 0 ? 'border-l border-slate-500/50' : ''}
                        `}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Panel - Track Editor */}
          <div className="lg:col-span-1">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-slate-700/50 sticky top-4">
              <div className="flex items-center gap-3 mb-6">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${selectedTrack.color} flex items-center justify-center text-white font-bold text-xl shadow-lg`}>
                  {selectedTrack.id}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{selectedTrack.name}</h2>
                  <p className="text-sm text-slate-400">Track Settings</p>
                </div>
              </div>

              <div className="space-y-5">
                {/* Track Volume */}
                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Track Volume</label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={selectedTrack.volume}
                    onChange={(e) => setTracks(prev => prev.map(t => 
                      t.id === selectedTrackId ? { ...t, volume: parseFloat(e.target.value) } : t
                    ))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>0%</span>
                    <span>{Math.round(selectedTrack.volume * 100)}%</span>
                    <span>100%</span>
                  </div>
                </div>

                {/* Waveform */}
                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Waveform</label>
                  <div className="grid grid-cols-2 gap-2">
                    {WAVEFORMS.map(waveform => (
                      <button
                        key={waveform}
                        onClick={() => setTracks(prev => prev.map(t => 
                          t.id === selectedTrackId ? { ...t, waveform } : t
                        ))}
                        className={`
                          py-2 px-3 rounded-lg text-sm font-medium transition-all
                          ${selectedTrack.waveform === waveform
                            ? 'bg-cyan-500 text-white'
                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                          }
                        `}
                      >
                        {waveform.charAt(0).toUpperCase() + waveform.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Octave */}
                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Octave</label>
                  <div className="flex gap-2">
                    {[-2, -1, 0, 1, 2].map(octave => (
                      <button
                        key={octave}
                        onClick={() => setTracks(prev => prev.map(t => 
                          t.id === selectedTrackId ? { ...t, octave } : t
                        ))}
                        className={`
                          flex-1 py-2 rounded-lg text-sm font-medium transition-all
                          ${selectedTrack.octave === octave
                            ? 'bg-cyan-500 text-white'
                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                          }
                        `}
                      >
                        {octave > 0 ? `+${octave}` : octave}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Delay */}
                <div>
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Delay Send</label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={selectedTrack.delay}
                    onChange={(e) => setTracks(prev => prev.map(t => 
                      t.id === selectedTrackId ? { ...t, delay: parseFloat(e.target.value) } : t
                    ))}
                    className="w-full accent-purple-500"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>Dry</span>
                    <span>{Math.round(selectedTrack.delay * 100)}%</span>
                    <span>Wet</span>
                  </div>
                </div>

                {/* Pattern Actions */}
                <div className="pt-4 border-t border-slate-700/50">
                  <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">Pattern</label>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <button
                      onClick={() => randomizePattern(selectedTrackId)}
                      className="py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      <span>🎲</span> Randomize
                    </button>
                    <button
                      onClick={() => clearPattern(selectedTrackId)}
                      className="py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      <span>🗑️</span> Clear
                    </button>
                  </div>
                  
                  {/* Presets */}
                  <div className="relative">
                    <button
                      onClick={() => setShowPresets(!showPresets)}
                      className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors text-sm"
                    >
                      📋 Load Preset {showPresets ? '▲' : '▼'}
                    </button>
                    
                    {showPresets && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-slate-800 rounded-lg shadow-xl border border-slate-700 z-10">
                        {Object.keys(PATTERN_PRESETS).map(preset => (
                          <button
                            key={preset}
                            onClick={() => loadPreset(preset)}
                            className="w-full px-4 py-2 text-left text-slate-300 hover:bg-slate-700 first:rounded-t-lg last:rounded-b-lg transition-colors text-sm"
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Step count */}
                <div className="pt-4 border-t border-slate-700/50">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Active Steps:</span>
                    <span className="text-cyan-400 font-mono">{selectedTrack.pattern.filter(Boolean).length}/16</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
