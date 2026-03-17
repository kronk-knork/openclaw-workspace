import { useState, useEffect, useRef, useCallback } from 'react'
import './App.css'

// Types
interface SynthState {
  waveform: OscillatorType
  attack: number
  decay: number
  sustain: number
  release: number
  filterCutoff: number
  filterResonance: number
  volume: number
}

const NOTE_FREQUENCIES: { [key: string]: number } = {
  'C': 261.63,
  'C#': 277.18,
  'D': 293.66,
  'D#': 311.13,
  'E': 329.63,
  'F': 349.23,
  'F#': 369.99,
  'G': 392.00,
  'G#': 415.30,
  'A': 440.00,
  'A#': 466.16,
  'B': 493.88,
}

function App() {
  const audioContextRef = useRef<AudioContext | null>(null)
  const activeOscillatorsRef = useRef<Map<string, { osc: OscillatorNode; gain: GainNode; filter: BiquadFilterNode }>>(new Map())
  const masterGainRef = useRef<GainNode | null>(null)
  
  const [isInitialized, setIsInitialized] = useState(false)
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set())
  
  const [params, setParams] = useState<SynthState>({
    waveform: 'sawtooth',
    attack: 0.05,
    decay: 0.3,
    sustain: 0.7,
    release: 0.5,
    filterCutoff: 2000,
    filterResonance: 5,
    volume: 0.5,
  })

  // Initialize audio context
  const initAudio = useCallback(() => {
    if (audioContextRef.current) return
    
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    audioContextRef.current = ctx
    
    const masterGain = ctx.createGain()
    masterGain.gain.value = params.volume
    masterGain.connect(ctx.destination)
    masterGainRef.current = masterGain
    
    setIsInitialized(true)
  }, [params.volume])

  // Play note
  const playNote = useCallback((note: string) => {
    if (!audioContextRef.current || !masterGainRef.current) return
    
    const ctx = audioContextRef.current
    const freq = NOTE_FREQUENCIES[note]
    if (!freq) return
    
    // Resume context if suspended
    if (ctx.state === 'suspended') {
      ctx.resume()
    }
    
    // Create oscillator
    const osc = ctx.createOscillator()
    osc.type = params.waveform
    osc.frequency.value = freq
    
    // Create filter
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = params.filterCutoff
    filter.Q.value = params.filterResonance
    
    // Create gain node for envelope
    const gain = ctx.createGain()
    gain.gain.value = 0
    
    // Connect: osc -> filter -> gain -> master
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(masterGainRef.current)
    
    // Start oscillator
    osc.start()
    
    // Attack
    const now = ctx.currentTime
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(0.3, now + params.attack)
    gain.gain.exponentialRampToValueAtTime(0.3 * params.sustain, now + params.attack + params.decay)
    
    // Store active oscillator
    activeOscillatorsRef.current.set(note, { osc, gain, filter })
    setActiveNotes(prev => new Set(prev).add(note))
  }, [params])

  // Stop note
  const stopNote = useCallback((note: string) => {
    const activeOsc = activeOscillatorsRef.current.get(note)
    if (!activeOsc || !audioContextRef.current) return
    
    const { osc, gain } = activeOsc
    const ctx = audioContextRef.current
    const now = ctx.currentTime
    
    // Release
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + params.release)
    
    // Stop after release
    osc.stop(now + params.release + 0.1)
    
    // Cleanup
    setTimeout(() => {
      activeOscillatorsRef.current.delete(note)
    }, (params.release + 0.2) * 1000)
    
    setActiveNotes(prev => {
      const newSet = new Set(prev)
      newSet.delete(note)
      return newSet
    })
  }, [params.release])

  // Update master volume when changed
  useEffect(() => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.setValueAtTime(params.volume, audioContextRef.current?.currentTime || 0)
    }
  }, [params.volume])

  // Keyboard mapping
  useEffect(() => {
    const keyMap: { [key: string]: string } = {
      'a': 'C', 'w': 'C#', 's': 'D', 'e': 'D#', 'd': 'E', 'f': 'F',
      't': 'F#', 'g': 'G', 'y': 'G#', 'h': 'A', 'u': 'A#', 'j': 'B',
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (keyMap[e.key] && !e.repeat) {
        playNote(keyMap[e.key])
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (keyMap[e.key]) {
        stopNote(keyMap[e.key])
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [playNote, stopNote])

  const whiteKeys = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
  const blackKeys = ['C#', 'D#', null, 'F#', 'G#', 'A#', null]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-8">
      <div className="w-full max-w-5xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">Octave Synth</h1>
          <p className="text-slate-400">Click keys or use keyboard (A-K) to play</p>
        </div>

        {/* Main Synth Panel */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 shadow-2xl border border-slate-700/50">
          
          {/* Initialize Button */}
          {!isInitialized && (
            <button
              onClick={initAudio}
              className="w-full mb-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold rounded-xl hover:from-cyan-400 hover:to-blue-400 transition-all transform hover:scale-[1.02] shadow-lg shadow-cyan-500/25"
            >
              Click to Initialize Audio
            </button>
          )}

          {/* Controls Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            
            {/* Waveform Selector */}
            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">Waveform</label>
              <select
                value={params.waveform}
                onChange={(e) => setParams({ ...params, waveform: e.target.value as OscillatorType })}
                className="w-full bg-slate-800 text-white rounded-lg px-3 py-2 border border-slate-600 focus:border-cyan-500 focus:outline-none transition-colors"
              >
                <option value="sine">Sine</option>
                <option value="square">Square</option>
                <option value="sawtooth">Sawtooth</option>
                <option value="triangle">Triangle</option>
              </select>
            </div>

            {/* ADSR Envelope */}
            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">Attack</label>
              <input
                type="range"
                min="0.01"
                max="2"
                step="0.01"
                value={params.attack}
                onChange={(e) => setParams({ ...params, attack: parseFloat(e.target.value) })}
                className="w-full accent-cyan-500"
              />
              <span className="text-xs text-slate-500 mt-1 block">{params.attack.toFixed(2)}s</span>
            </div>

            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">Decay</label>
              <input
                type="range"
                min="0.01"
                max="2"
                step="0.01"
                value={params.decay}
                onChange={(e) => setParams({ ...params, decay: parseFloat(e.target.value) })}
                className="w-full accent-cyan-500"
              />
              <span className="text-xs text-slate-500 mt-1 block">{params.decay.toFixed(2)}s</span>
            </div>

            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">Sustain</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={params.sustain}
                onChange={(e) => setParams({ ...params, sustain: parseFloat(e.target.value) })}
                className="w-full accent-cyan-500"
              />
              <span className="text-xs text-slate-500 mt-1 block">{Math.round(params.sustain * 100)}%</span>
            </div>

            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">Release</label>
              <input
                type="range"
                min="0.01"
                max="3"
                step="0.01"
                value={params.release}
                onChange={(e) => setParams({ ...params, release: parseFloat(e.target.value) })}
                className="w-full accent-cyan-500"
              />
              <span className="text-xs text-slate-500 mt-1 block">{params.release.toFixed(2)}s</span>
            </div>

            {/* Filter */}
            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">Filter Cutoff</label>
              <input
                type="range"
                min="100"
                max="10000"
                step="100"
                value={params.filterCutoff}
                onChange={(e) => setParams({ ...params, filterCutoff: parseInt(e.target.value) })}
                className="w-full accent-purple-500"
              />
              <span className="text-xs text-slate-500 mt-1 block">{params.filterCutoff}Hz</span>
            </div>

            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50">
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">Resonance</label>
              <input
                type="range"
                min="0"
                max="20"
                step="0.5"
                value={params.filterResonance}
                onChange={(e) => setParams({ ...params, filterResonance: parseFloat(e.target.value) })}
                className="w-full accent-purple-500"
              />
              <span className="text-xs text-slate-500 mt-1 block">{params.filterResonance}Q</span>
            </div>

            {/* Master Volume */}
            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700/50 lg:col-span-2">
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-3">Master Volume</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={params.volume}
                onChange={(e) => setParams({ ...params, volume: parseFloat(e.target.value) })}
                className="w-full accent-emerald-500"
              />
              <span className="text-xs text-slate-500 mt-1 block">{Math.round(params.volume * 100)}%</span>
            </div>
          </div>

          {/* Keyboard */}
          <div className="relative select-none">
            {/* White Keys */}
            <div className="flex justify-center gap-1">
              {whiteKeys.map((note) => (
                <button
                  key={note}
                  onMouseDown={() => playNote(note)}
                  onMouseUp={() => stopNote(note)}
                  onMouseLeave={() => stopNote(note)}
                  onTouchStart={(e) => { e.preventDefault(); playNote(note) }}
                  onTouchEnd={(e) => { e.preventDefault(); stopNote(note) }}
                  className={`
                    relative w-14 h-48 rounded-b-lg transition-all duration-75
                    ${activeNotes.has(note) 
                      ? 'bg-gradient-to-b from-slate-300 to-slate-400 shadow-inner transform translate-y-1' 
                      : 'bg-gradient-to-b from-white to-slate-200 shadow-lg hover:from-slate-50 hover:to-slate-200'
                    }
                  `}
                >
                  <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-slate-600 font-medium text-sm">
                    {note}
                  </span>
                </button>
              ))}
            </div>

            {/* Black Keys */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 flex gap-8 pointer-events-none">
              {blackKeys.map((note, index) => (
                note ? (
                  <button
                    key={note}
                    onMouseDown={() => playNote(note)}
                    onMouseUp={() => stopNote(note)}
                    onMouseLeave={() => stopNote(note)}
                    onTouchStart={(e) => { e.preventDefault(); playNote(note) }}
                    onTouchEnd={(e) => { e.preventDefault(); stopNote(note) }}
                    className={`
                      pointer-events-auto w-8 h-28 rounded-b-lg transition-all duration-75 -ml-4 first:ml-0
                      ${activeNotes.has(note)
                        ? 'bg-gradient-to-b from-slate-700 to-slate-800 shadow-inner transform translate-y-1'
                        : 'bg-gradient-to-b from-slate-800 to-black shadow-lg hover:from-slate-700 hover:to-slate-900'
                      }
                    `}
                    style={{ marginLeft: index === 0 ? '28px' : '28px' }}
                  >
                    <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-slate-400 text-xs">
                      {note}
                    </span>
                  </button>
                ) : (
                  <div key={`gap-${index}`} className="w-8" style={{ marginLeft: '28px' }} />
                )
              ))}
            </div>
          </div>

          {/* Keyboard Shortcuts */}
          <div className="mt-6 text-center">
            <div className="inline-flex gap-4 text-xs text-slate-500">
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">A</kbd> C</span>
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">W</kbd> C#</span>
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">S</kbd> D</span>
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">E</kbd> D#</span>
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">D</kbd> E</span>
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">F</kbd> F</span>
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">T</kbd> F#</span>
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">G</kbd> G</span>
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">Y</kbd> G#</span>
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">H</kbd> A</span>
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">U</kbd> A#</span>
              <span><kbd className="bg-slate-700 px-2 py-1 rounded text-slate-300">J</kbd> B</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
