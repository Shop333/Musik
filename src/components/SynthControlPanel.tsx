import { Activity, Sliders, Music4 } from "lucide-react";
import { SynthPreset, MyOscillatorType } from "../types";

interface SynthControlPanelProps {
  preset: SynthPreset;
  rootNote: string;
  scale: string;
  tempo: number;
  onPresetChange: (updated: Partial<SynthPreset>) => void;
  onRootNoteChange: (note: string) => void;
  onScaleChange: (scale: any) => void;
  onTempoChange: (tempo: number) => void;
}

export default function SynthControlPanel({
  preset,
  rootNote,
  scale,
  tempo,
  onPresetChange,
  onRootNoteChange,
  onScaleChange,
  onTempoChange
}: SynthControlPanelProps) {
  
  const oscTypes: { id: MyOscillatorType; name: string }[] = [
    { id: "sine", name: "SINE (Smooth)" },
    { id: "triangle", name: "TRIANGLE (Warm)" },
    { id: "sawtooth", name: "SAWTOOTH (Retro)" },
    { id: "square", name: "SQUARE (Arcade)" }
  ];

  const rootNotes = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const scales = ["minor", "major", "pentatonic", "phrygian", "chromatic"];

  return (
    <div className="rounded-[32px] border border-white/10 bg-white/5 p-6 backdrop-blur-2xl space-y-6">
      
      {/* Waveform Selection */}
      <div>
        <h3 className="flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-wider text-[#E0D8D0]/80 mb-3">
          <Activity className="h-3.5 w-3.5 text-[#ff4e00]" />
          Karakter Gelombang (Oscillator)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {oscTypes.map((type) => {
            const isSelected = preset.oscillatorType === type.id;
            return (
              <button
                key={type.id}
                onClick={() => onPresetChange({ oscillatorType: type.id })}
                className={`
                  rounded-xl px-2.5 py-1.5 text-left font-mono text-[10px] tracking-wide font-bold transition duration-150 border
                  ${isSelected
                    ? "bg-neutral-950/60 text-[#ff4e00] border-[#ff4e00]/60 shadow shadow-orange-950/20 ring-1 ring-[#ff4e00]/20"
                    : "bg-white/5 text-[#E0D8D0]/60 border-white/5 hover:bg-white/10 hover:text-[#E0D8D0]"
                  }
                `}
              >
                <div className="flex items-center justify-between">
                  <span>{type.name}</span>
                  {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-[#ff4e00] animate-pulse" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Global Song Configs */}
      <div>
        <h3 className="flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-wider text-[#E0D8D0]/80 mb-3.5">
          <Music4 className="h-3.5 w-3.5 text-[#ff4e00]" />
          General & Tangga Nada (Scale)
        </h3>
        
        <div className="grid grid-cols-2 gap-3.5">
          {/* Root note selection */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-mono text-[#E0D8D0]/60 uppercase">Root Note</label>
            <select
              value={rootNote}
              onChange={(e) => onRootNoteChange(e.target.value)}
              className="w-full rounded-xl bg-neutral-950/60 border border-white/10 p-2 font-mono text-xs text-[#E0D8D0] outline-none focus:border-[#ff4e00]/80 focus:ring-1 focus:ring-[#ff4e00]/20"
            >
              {rootNotes.map(n => (
                <option key={n} value={n} className="bg-neutral-950 text-[#E0D8D0]">{n}</option>
              ))}
            </select>
          </div>

          {/* Scale selection */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-mono text-[#E0D8D0]/60 uppercase">Tangga Nada (Scale)</label>
            <select
              value={scale}
              onChange={(e) => onScaleChange(e.target.value as any)}
              className="w-full rounded-xl bg-neutral-950/60 border border-white/10 p-2 font-mono text-xs text-[#E0D8D0] outline-none focus:border-[#ff4e00]/80 focus:ring-1 focus:ring-[#ff4e00]/20 capitalize"
            >
              {scales.map(s => (
                <option key={s} value={s} className="bg-neutral-950 text-[#E0D8D0]">{s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* BPM Tempo slider */}
        <div className="mt-4 space-y-2">
          <div className="flex justify-between items-center text-[10px] font-mono text-[#E0D8D0]/80">
            <span className="text-[#E0D8D0]/60 uppercase">Tempo (BPM):</span>
            <span className="font-bold text-[#ff4e00]">{tempo} BPM</span>
          </div>
          <input
            type="range"
            min={60}
            max={180}
            step={1}
            value={tempo}
            onChange={(e) => onTempoChange(Number(e.target.value))}
            className="w-full h-1 bg-neutral-950 rounded-lg appearance-none cursor-pointer accent-[#ff4e00]"
          />
        </div>
      </div>

      {/* ADSR & Filter sliders */}
      <div>
        <h3 className="flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-wider text-[#E0D8D0]/80 mb-3.5">
          <Sliders className="h-3.5 w-3.5 text-[#ff4e00]" />
          Karakter Suara (Envelope ADSR & Filter)
        </h3>

        <div className="space-y-3">
          {/* Attack */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-[#E0D8D0]/60">Attack (Kecepatan Ketukan Awal):</span>
              <span className="text-[#E0D8D0] font-semibold">{preset.attack.toFixed(2)}s</span>
            </div>
            <input
              type="range"
              min={0.01}
              max={1.0}
              step={0.01}
              value={preset.attack}
              onChange={(e) => onPresetChange({ attack: Number(e.target.value) })}
              className="w-full h-1 bg-neutral-950 rounded-lg appearance-none cursor-pointer accent-[#ff4e00]"
            />
          </div>

          {/* Decay */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-[#E0D8D0]/60">Decay (Kemerosotan Nada):</span>
              <span className="text-[#E0D8D0] font-semibold">{preset.decay.toFixed(2)}s</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={1.0}
              step={0.01}
              value={preset.decay}
              onChange={(e) => onPresetChange({ decay: Number(e.target.value) })}
              className="w-full h-1 bg-neutral-950 rounded-lg appearance-none cursor-pointer accent-[#ff4e00]"
            />
          </div>

          {/* Sustain */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-[#E0D8D0]/60">Sustain (Kekuatan Nada Konstan):</span>
              <span className="text-[#E0D8D0] font-semibold">{Math.round(preset.sustain * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1.0}
              step={0.05}
              value={preset.sustain}
              onChange={(e) => onPresetChange({ sustain: Number(e.target.value) })}
              className="w-full h-1 bg-neutral-950 rounded-lg appearance-none cursor-pointer accent-[#ff4e00]"
            />
          </div>

          {/* Release */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-[#E0D8D0]/60">Release (Gema Nada Terakhir):</span>
              <span className="text-[#E0D8D0] font-semibold">{preset.release.toFixed(2)}s</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1.5}
              step={0.05}
              value={preset.release}
              onChange={(e) => onPresetChange({ release: Number(e.target.value) })}
              className="w-full h-1 bg-neutral-950 rounded-lg appearance-none cursor-pointer accent-[#ff4e00]"
            />
          </div>

          {/* Lowpass Filter Cutoff */}
          <div className="space-y-1 pt-2 border-t border-white/5">
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-[#E0D8D0]/60">Filter Cutoff (Frekuensi Potong):</span>
              <span className="text-[#ff4e00] font-semibold">{preset.filterCutoff} Hz</span>
            </div>
            <input
              type="range"
              min={100}
              max={4500}
              step={50}
              value={preset.filterCutoff}
              onChange={(e) => onPresetChange({ filterCutoff: Number(e.target.value) })}
              className="w-full h-1 bg-neutral-950 rounded-lg appearance-none cursor-pointer accent-[#ff4e00]"
            />
          </div>

          {/* Lowpass Filter Resonance (Q) */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-[#E0D8D0]/60">Resonance (Ketajaman Filter Q):</span>
              <span className="text-[#ff4e00] font-semibold">{preset.filterResonance.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={15.0}
              step={0.1}
              value={preset.filterResonance}
              onChange={(e) => onPresetChange({ filterResonance: Number(e.target.value) })}
              className="w-full h-1 bg-neutral-950 rounded-lg appearance-none cursor-pointer accent-[#ff4e00]"
            />
          </div>
        </div>
      </div>

    </div>
  );
}
