import { MusicPreset } from "../types";

export const DEFAULT_PRESETS: Record<string, MusicPreset> = {
  synthwave: {
    title: "Neon Retro Wave",
    description: "Alunan retro synthwave bergaya tahun 80-an dengan bassline gemuk dan tempo mantap, cocok untuk suasana berkendara malam hari melintasi kota lampu neon fiksi ilmiah.",
    tempo: 115,
    scale: "minor",
    rootNote: "A",
    synthPreset: {
      oscillatorType: "sawtooth",
      attack: 0.05,
      decay: 0.15,
      sustain: 0.5,
      release: 0.35,
      filterCutoff: 1600,
      filterResonance: 3.0
    },
    drumSequencer: {
      kick:  [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
      snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
      hihat: [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false],
      clap:  [false, false, false, false, false, false, false, false, false, false, false, false, true, false, false, true]
    },
    melodySequencer: [
      { step: 0, noteIndex: 0 },
      { step: 2, noteIndex: 2 },
      { step: 4, noteIndex: 4 },
      { step: 6, noteIndex: 3 },
      { step: 8, noteIndex: 7 },
      { step: 10, noteIndex: 4 },
      { step: 12, noteIndex: 3 },
      { step: 14, noteIndex: 2 }
    ]
  },
  cyberpunk: {
    title: "Cyberpunk Cyber-Drive",
    description: "Ketukan drum bertenaga tinggi yang dikombinasikan dengan melodi distorsi synthesizer sawtooth tajam untuk memberikan nuansa distopia siber-industri futuristik.",
    tempo: 135,
    scale: "phrygian",
    rootNote: "F",
    synthPreset: {
      oscillatorType: "square",
      attack: 0.01,
      decay: 0.22,
      sustain: 0.4,
      release: 0.2,
      filterCutoff: 1000,
      filterResonance: 6.5
    },
    drumSequencer: {
      kick:  [true, false, false, true, false, false, true, false, true, false, false, true, false, false, true, false],
      snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
      hihat: [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true],
      clap:  [false, false, false, false, false, true, false, false, false, false, false, false, false, true, false, false]
    },
    melodySequencer: [
      { step: 0, noteIndex: 0 },
      { step: 1, noteIndex: 1 },
      { step: 3, noteIndex: 0 },
      { step: 4, noteIndex: 4 },
      { step: 6, noteIndex: 3 },
      { step: 8, noteIndex: 1 },
      { step: 10, noteIndex: 0 },
      { step: 12, noteIndex: 5 },
      { step: 14, noteIndex: 4 }
    ]
  },
  ambient: {
    title: "Nebula Sleep Ambient",
    description: "Sintesis meditasi hangat mengalir lambat dengan aransemen harmonis yang luas. Tanpa drum agresif, menghasilkan atmosfer luar angkasa yang tenang.",
    tempo: 75,
    scale: "pentatonic",
    rootNote: "E",
    synthPreset: {
      oscillatorType: "triangle",
      attack: 0.6,
      decay: 0.6,
      sustain: 0.8,
      release: 1.2,
      filterCutoff: 800,
      filterResonance: 1.2
    },
    drumSequencer: {
      kick:  [true, false, false, false, false, false, false, false, true, false, false, false, false, false, false, false],
      snare: [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
      hihat: [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false],
      clap:  [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false]
    },
    melodySequencer: [
      { step: 0, noteIndex: 0 },
      { step: 4, noteIndex: 2 },
      { step: 8, noteIndex: 4 },
      { step: 12, noteIndex: 3 }
    ]
  },
  chiptune: {
    title: "Sega Retro Arcade",
    description: "Musik chiptune retro 8-bit yang ceria penuh nostalgia layaknya melompati rintangan konsol klasik tahun 90-an dengan tempo cepat melompat-lompat.",
    tempo: 130,
    scale: "major",
    rootNote: "C",
    synthPreset: {
      oscillatorType: "square",
      attack: 0.02,
      decay: 0.1,
      sustain: 0.45,
      release: 0.12,
      filterCutoff: 2800,
      filterResonance: 0.8
    },
    drumSequencer: {
      kick:  [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
      snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
      hihat: [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false],
      clap:  [false, false, true, false, false, false, false, false, false, false, true, false, false, false, false, false]
    },
    melodySequencer: [
      { step: 0, noteIndex: 0 },
      { step: 2, noteIndex: 2 },
      { step: 4, noteIndex: 4 },
      { step: 5, noteIndex: 5 },
      { step: 8, noteIndex: 7 },
      { step: 10, noteIndex: 9 },
      { step: 12, noteIndex: 11 },
      { step: 14, noteIndex: 7 }
    ]
  }
};
