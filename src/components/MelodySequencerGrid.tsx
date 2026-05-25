import { Music, Trash2 } from "lucide-react";
import { MelodyStep, MusicScaleType } from "../types";
import { getFrequencyForDegree, musicEngine } from "../utils/audioEngine";

interface MelodySequencerGridProps {
  melodySequencer: MelodyStep[];
  currentStep: number;
  isPlaying: boolean;
  scale: MusicScaleType;
  rootNote: string;
  synthPreset: any;
  onMelodyToggle: (step: number, noteIndex: number) => void;
  onClearMelody: () => void;
}

export default function MelodySequencerGrid({
  melodySequencer,
  currentStep,
  isPlaying,
  scale,
  rootNote,
  synthPreset,
  onMelodyToggle,
  onClearMelody
}: MelodySequencerGridProps) {
  
  // 8 Rows representing scale degree steps: Root (0) up to Octave (7)
  const pitchRowIndices = [7, 6, 5, 4, 3, 2, 1, 0];
  
  const getPitchLabel = (idx: number) => {
    switch (idx) {
      case 7: return "OCTAVE";
      case 6: return "7th DEGREE";
      case 5: return "6th DEGREE";
      case 4: return "PERFECT 5th";
      case 3: return "PERFECT 4th";
      case 2: return "3rd DEGREE";
      case 1: return "2nd DEGREE";
      case 0: return "ROOT NOTE";
      default: return `TONE ${idx + 1}`;
    }
  };

  const getPitchFreq = (idx: number) => {
    return getFrequencyForDegree(rootNote, scale, idx, 0);
  };

  const isStepActive = (stepIdx: number, pitchIdx: number) => {
    return melodySequencer.some(s => s.step === stepIdx && s.noteIndex === pitchIdx);
  };

  const handlePreviewPitch = (pitchIdx: number) => {
    const freq = getPitchFreq(pitchIdx);
    musicEngine.playSynthNote(freq, synthPreset, 0.45);
  };

  return (
    <div className="rounded-[32px] border border-white/10 bg-white/5 p-6 backdrop-blur-2xl">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 font-sans text-base font-semibold text-[#E0D8D0]">
            <Music className="h-4.5 w-4.5 text-[#ff4e00]" />
            Melody Sequencer & AI Synthesizer
          </h2>
          <p className="text-[#E0D8D0]/60 text-xs mt-0.5">
            Susun progresi nada melodi synth Anda (skala aktif: <span className="text-[#ff4e00] font-mono font-medium">{rootNote} {scale}</span>).
          </p>
        </div>

        <button
          onClick={onClearMelody}
          className="flex items-center gap-1 rounded-lg bg-red-950/20 hover:bg-red-900/30 text-rose-300 px-2.5 py-1 text-[10px] tracking-wider transition border border-rose-900/20 self-end sm:self-auto"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Hapus Melodi
        </button>
      </div>

      <div className="space-y-1.5 overflow-x-auto pb-1 mt-6">
        {pitchRowIndices.map((pitchIdx) => {
          const freq = getPitchFreq(pitchIdx);
          
          return (
            <div key={pitchIdx} className="flex min-w-[500px] items-center space-x-3 select-none">
              
              {/* Pitch Trigger Label */}
              <button
                onClick={() => handlePreviewPitch(pitchIdx)}
                className="flex h-8.5 w-28 items-center justify-between rounded-xl bg-white/5 border border-white/10 hover:border-[#ff4e00]/80 hover:bg-white/10 px-2.5 text-left text-[#E0D8D0] shadow transition duration-100 group active:scale-95"
                title="Pratinjau nada synthesizer ini"
              >
                <div className="flex flex-col">
                  <span className="font-mono text-[8px] font-bold tracking-wider group-hover:text-[#ff4e00] transition-colors uppercase">
                    {getPitchLabel(pitchIdx)}
                  </span>
                  <span className="font-mono text-[8px] text-[#E0D8D0]/40 font-medium">
                    {freq.toFixed(1)} Hz
                  </span>
                </div>
                <span className="text-[8px] px-1 bg-neutral-950/60 border border-white/5 rounded group-hover:bg-[#ff4e00]/20 font-bold font-mono text-[#E0D8D0]/60 group-hover:text-[#ff4e00] text-center">
                  +{pitchIdx}
                </span>
              </button>

              {/* Steps row */}
              <div className="grid flex-1 grid-cols-16 gap-1.5 bg-neutral-950/40 p-1 rounded-xl border border-white/5">
                {Array.from({ length: 16 }).map((_, stepIdx) => {
                  const isActive = isStepActive(stepIdx, pitchIdx);
                  const isCurrent = isPlaying && currentStep === stepIdx;
                  
                  // Group styling helper - visually group steps in beats of 4
                  const beatGroup = Math.floor(stepIdx / 4);
                  const isEvenBeat = beatGroup % 2 === 0;

                  return (
                    <button
                      key={stepIdx}
                      onClick={() => onMelodyToggle(stepIdx, pitchIdx)}
                      className={`
                        h-7 rounded-md transition-all duration-150 relative overflow-hidden flex items-center justify-center
                        ${isActive 
                          ? "bg-gradient-to-br from-[#ff4e00] to-[#ea580c] shadow shadow-orange-500/20 ring-1 ring-white/10" 
                          : isEvenBeat 
                            ? "bg-white/5 hover:bg-white/10 border border-white/5 text-[#E0D8D0]" 
                            : "bg-white/[0.01] hover:bg-white/10 border border-white/5 text-[#E0D8D0]/60"
                        }
                        ${isCurrent ? "ring-2 ring-[#ff4e00] shadow-[0_0_15px_rgba(255,78,0,0.4)] scale-[1.05] z-10" : ""}
                      `}
                    >
                      {isCurrent && (
                        <div className="absolute inset-0 bg-[#ff4e00]/10 mix-blend-screen pointer-events-none" />
                      )}
                      
                      {/* Active indicator dot */}
                      {isActive && (
                        <div className="h-1 w-1 rounded-full bg-white animate-pulse" />
                      )}
                    </button>
                  );
                })}
              </div>

            </div>
          );
        })}
      </div>

      {/* Sequencer Footer helpers */}
      <div className="mt-4 flex justify-between text-[10px] font-mono text-[#E0D8D0]/40 px-1 min-w-[500px]">
        <div className="w-28" />
        <div className="grid flex-1 grid-cols-16 gap-1.5 text-center pr-1.5">
          {Array.from({ length: 16 }).map((_, idx) => (
            <span 
              key={idx} 
              className={`font-semibold ${idx === currentStep && isPlaying ? "text-[#ff4e00]" : ""}`}
            >
              {(idx + 1).toString().padStart(2, '0')}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
