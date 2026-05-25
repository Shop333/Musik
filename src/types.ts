export type MyOscillatorType = "sine" | "triangle" | "sawtooth" | "square";

export interface SynthPreset {
  oscillatorType: MyOscillatorType;
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  filterCutoff: number;
  filterResonance: number;
}

export interface DrumSequencer {
  kick: boolean[];
  snare: boolean[];
  hihat: boolean[];
  clap: boolean[];
}

export interface MelodyStep {
  step: number;
  noteIndex: number;
}

export type MusicScaleType = "minor" | "major" | "pentatonic" | "phrygian" | "chromatic";

export interface MusicPreset {
  title: string;
  description: string;
  tempo: number;
  scale: MusicScaleType;
  rootNote: string;
  synthPreset: SynthPreset;
  drumSequencer: DrumSequencer;
  melodySequencer: MelodyStep[];
}
