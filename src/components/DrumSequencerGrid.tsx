import { Trash2, Disc, RefreshCw, Volume2 } from "lucide-react";
import { DrumSequencer } from "../types";
import { musicEngine } from "../utils/audioEngine";

interface DrumSequencerGridProps {
  drumSequencer: DrumSequencer;
  currentStep: number;
  isPlaying: boolean;
  onStepToggle: (instrument: keyof DrumSequencer, stepIndex: number) => void;
  onClearSequencer: () => void;
  onLoadTemplate: (templateKey: "basic" | "trap" | "techno" | "minimal") => void;
}

export default function DrumSequencerGrid({
  drumSequencer,
  currentStep,
  isPlaying,
  onStepToggle,
  onClearSequencer,
  onLoadTemplate
}: DrumSequencerGridProps) {
  
  const instruments: { id: keyof DrumSequencer; name: string; color: string; playFn: () => void }[] = [
    { id: "kick", name: "KICK BASS", color: "from-[#ff4e00] to-[#ea580c]", playFn: () => musicEngine.playKick() },
    { id: "snare", name: "SNARE HIT", color: "from-[#ea580c] to-[#3a1510]", playFn: () => musicEngine.playSnare() },
    { id: "hihat", name: "HI-HAT", color: "from-yellow-500 to-[#ff4e00]", playFn: () => musicEngine.playHihat() },
    { id: "clap", name: "HAND CLAP", color: "from-[#E0D8D0] to-neutral-600", playFn: () => musicEngine.playClap() }
  ];

  return (
    <div className="rounded-[32px] border border-white/10 bg-white/5 p-6 backdrop-blur-2xl">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 font-sans text-base font-semibold text-[#E0D8D0]">
            <Disc className="h-4.5 w-4.5 animate-spin-slow text-[#ff4e00]" />
            Rhythm Grid & Drum Machine
          </h2>
          <p className="text-[#E0D8D0]/60 text-xs mt-0.5">
            Aktifkan kotak untuk menyusun beat ritme (Kiri ke Kanan).
          </p>
        </div>

        {/* Templates and Clear button */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] uppercase font-mono text-neutral-500 hidden xl:inline">Templates:</span>
          <button
            onClick={() => onLoadTemplate("techno")}
            className="rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-[#E0D8D0] font-medium px-2.5 py-1 text-[10px] tracking-wider transition"
          >
            Four-on-Floor
          </button>
          <button
            onClick={() => onLoadTemplate("trap")}
            className="rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-[#E0D8D0] font-medium px-2.5 py-1 text-[10px] tracking-wider transition"
          >
            Trap Beat
          </button>
          <button
            onClick={() => onLoadTemplate("minimal")}
            className="rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-[#E0D8D0] font-medium px-2.5 py-1 text-[10px] tracking-wider transition"
          >
            Ambient Tick
          </button>
          <button
            onClick={onClearSequencer}
            className="flex items-center gap-1 rounded-lg bg-red-950/20 hover:bg-red-900/30 text-rose-300 px-2.5 py-1 text-[10px] tracking-wider transition border border-rose-900/20"
          >
            <Trash2 className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Grid container */}
      <div className="space-y-3.5 overflow-x-auto pb-1 mt-6">
        {instruments.map((inst) => {
          const rowSteps = drumSequencer[inst.id] || Array(16).fill(false);
          return (
            <div key={inst.id} className="flex min-w-[500px] items-center space-x-3 select-none">
              {/* Instrument header preview button */}
              <button
                onClick={inst.playFn}
                className={`flex h-10 w-28 items-center justify-between rounded-xl bg-gradient-to-r ${inst.color} p-2.5 text-left text-white shadow-lg transition active:scale-95 duration-100 hover:brightness-110`}
                title={`Pratinjau ${inst.name}`}
              >
                <span className="font-mono text-[9px] font-bold tracking-wider">{inst.name}</span>
                <Volume2 className="h-3.5 w-3.5 opacity-80" />
              </button>

              {/* 16 sequencer steps */}
              <div className="grid flex-1 grid-cols-16 gap-1.5 bg-neutral-950/40 p-1.5 rounded-xl border border-white/5">
                {Array.from({ length: 16 }).map((_, stepIdx) => {
                   const isActive = rowSteps[stepIdx];
                   const isCurrent = isPlaying && currentStep === stepIdx;
                   
                   // Group styling helper - visually group steps in beats of 4 (four-on-the-floor division)
                   const beatGroup = Math.floor(stepIdx / 4);
                   const isEvenBeat = beatGroup % 2 === 0;

                   return (
                     <button
                       key={stepIdx}
                       onClick={() => onStepToggle(inst.id, stepIdx)}
                       className={`
                         h-8 rounded-lg transition-all duration-150 relative overflow-hidden flex items-center justify-center
                         ${isActive 
                           ? `bg-gradient-to-br ${inst.color} ring-1 ring-white/20 shadow-md` 
                           : isEvenBeat 
                             ? "bg-white/5 hover:bg-white/10 border border-white/5 text-[#E0D8D0]" 
                             : "bg-white/[0.01] hover:bg-white/10 border border-white/5 text-[#E0D8D0]/60"
                         }
                         ${isCurrent ? "ring-2 ring-[#ff4e00] shadow-[0_0_15px_rgba(255,78,0,0.4)] scale-[1.05] z-10" : ""}
                       `}
                     >
                       {/* Current playhead pointer slice element */}
                       {isCurrent && (
                         <div className="absolute inset-0 bg-[#ff4e00]/10 mix-blend-screen pointer-events-none animate-pulse" />
                       )}
                       
                       {/* Tiny beat index numbers on first step of each group */}
                       {stepIdx % 4 === 0 && !isActive && (
                         <span className="text-[8px] font-mono font-semibold text-neutral-600">
                           {Math.floor(stepIdx / 4) + 1}
                         </span>
                       )}
                     </button>
                   );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Grid footer helpers */}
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
