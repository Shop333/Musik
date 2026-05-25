import { SynthPreset, MyOscillatorType, MusicScaleType } from "../types";

// Base frequencies for root notes at Octave 4
export const ROOT_FREQS: Record<string, number> = {
  "C": 261.63,
  "C#": 277.18,
  "D": 293.66,
  "D#": 311.13,
  "E": 329.63,
  "F": 349.23,
  "F#": 369.99,
  "G": 392.00,
  "G#": 415.30,
  "A": 440.00,
  "A#": 466.16,
  "B": 493.88
};

// Semitones intervals for each scale from the root note
export const SCALE_INTERVALS: Record<MusicScaleType, number[]> = {
  "major": [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
  "minor": [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19],
  "pentatonic": [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26],
  "phrygian": [0, 1, 3, 5, 7, 8, 10, 12, 13, 15, 17, 19],
  "chromatic": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
};

// Helper to convert note scale degree index to actual frequency
export function getFrequencyForDegree(rootNote: string, scale: MusicScaleType, noteIndex: number, octaveOffset: number = 0): number {
  const baseFreq = ROOT_FREQS[rootNote] || 261.63;
  const intervals = SCALE_INTERVALS[scale] || SCALE_INTERVALS.minor;
  
  // Calculate relative semitones
  let semitones = 0;
  if (noteIndex < 0) {
    // Wrap noteIndex negative bounds
    const absIdx = Math.abs(noteIndex);
    const scaleCycles = Math.ceil(absIdx / intervals.length);
    const indexInScale = (intervals.length - (absIdx % intervals.length)) % intervals.length;
    semitones = intervals[indexInScale] - (scaleCycles * 12);
  } else {
    const scaleCycles = Math.floor(noteIndex / intervals.length);
    const indexInScale = noteIndex % intervals.length;
    semitones = intervals[indexInScale] + (scaleCycles * 12);
  }
  
  // Apply octave offset
  semitones += octaveOffset * 12;
  
  return baseFreq * Math.pow(2, semitones / 12);
}

// Audio AudioEngine controller
export class AudioEngine {
  public ctx: AudioContext | null = null;
  public masterGain: GainNode | null = null;
  public analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    // Lazy initializing of the AudioContext on interactions
  }

  // Initializing Web Audio context
  public init() {
    if (this.ctx) return;
    
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.35, this.ctx.currentTime); // default volume 35%
    
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    
    // Connections: Source -> MasterGain -> Analyser -> Destination
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    
    // Generate white noise buffer
    const bufferSize = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const channelData = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      channelData[i] = Math.random() * 2 - 1;
    }
  }

  // Adjust volume between 0 and 1
  public setVolume(volume: number) {
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.setValueAtTime(volume, this.ctx.currentTime);
  }

  // Play a Synth Note based on current preset and frequency
  public playSynthNote(frequency: number, preset: SynthPreset, duration: number = 0.4) {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    
    const now = this.ctx.currentTime;
    
    // Create nodes
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gainNode = this.ctx.createGain();
    
    // Synth configurations
    osc.type = preset.oscillatorType as MyOscillatorType || "sawtooth";
    osc.frequency.setValueAtTime(frequency, now);
    
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(preset.filterCutoff, now);
    filter.Q.setValueAtTime(preset.filterResonance, now);
    
    // ADSR Envelope calculation
    const attack = Math.max(0.005, preset.attack);
    const decay = Math.max(0.01, preset.decay);
    const sustain = Math.min(1.0, Math.max(0.01, preset.sustain));
    const release = Math.max(0.01, preset.release);
    
    gainNode.gain.setValueAtTime(0, now);
    // Attack
    gainNode.gain.linearRampToValueAtTime(0.6, now + attack);
    // Decay -> Sustain
    gainNode.gain.exponentialRampToValueAtTime(sustain * 0.6, now + attack + decay);
    // Sustain duration and Release
    const sustainDuration = Math.max(0.05, duration - attack - decay);
    const noteOffTime = now + attack + decay + sustainDuration;
    
    gainNode.gain.setValueAtTime(sustain * 0.6, noteOffTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, noteOffTime + release);
    
    // Connection paths
    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain);
    
    // Start and Stop scheduling
    osc.start(now);
    osc.stop(noteOffTime + release + 0.1);
  }

  // Synthesize customized Kick Drums
  public playKick(timeOffset: number = 0) {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime + timeOffset;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = "triangle";
    // Pitch sweep: fast sweep from 150Hz to 40Hz
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.12);

    // Amplitude Envelope
    gainNode.gain.setValueAtTime(1.0, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  // Synthesize Snare Drum
  public playSnare(timeOffset: number = 0) {
    this.init();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = this.ctx.currentTime + timeOffset;
    
    // Snare fundamental tone (with triangle)
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.1);

    oscGain.gain.setValueAtTime(0.3, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    
    // Snare white noise snare crack snapshot
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = this.noiseBuffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = "highpass";
    noiseFilter.frequency.setValueAtTime(1000, now);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.7, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.11);
    noiseSource.start(now);
    noiseSource.stop(now + 0.2);
  }

  // Synthesize Hi-hat sound
  public playHihat(timeOffset: number = 0) {
    this.init();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = this.ctx.currentTime + timeOffset;
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = this.noiseBuffer;

    // Hi-hat filtering (very high bandpass/highpass filter focus)
    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.setValueAtTime(8000, now);
    bandpass.Q.setValueAtTime(4, now);

    const hiGain = this.ctx.createGain();
    hiGain.gain.setValueAtTime(0.4, now);
    hiGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05); // very short linear decay

    noiseSource.connect(bandpass);
    bandpass.connect(hiGain);
    hiGain.connect(this.masterGain);

    noiseSource.start(now);
    noiseSource.stop(now + 0.08);
  }

  // Synthesize hand claps
  public playClap(timeOffset: number = 0) {
    this.init();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = this.ctx.currentTime + timeOffset;
    
    // Multiple short noise bursts for hand clap texture
    const triggerBurst = (delay: number, duration: number, finalExp: boolean = false) => {
      if (!this.ctx || !this.noiseBuffer || !this.masterGain) return;
      const t = now + delay;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1200, t);
      filter.Q.setValueAtTime(2.0, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.5, t);
      if (finalExp) {
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      } else {
        gain.gain.setValueAtTime(0.5, t + duration - 0.002);
        gain.gain.setValueAtTime(0.0, t + duration);
      }

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      noise.start(t);
      noise.stop(t + duration + 0.01);
    };

    // Three rapid attack bursts followed by a wider tail release
    triggerBurst(0.0, 0.012);
    triggerBurst(0.012, 0.012);
    triggerBurst(0.024, 0.08, true);
  }
}

// Export single audio engine instance
export const musicEngine = new AudioEngine();
