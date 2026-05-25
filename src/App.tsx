import React, { useState, useEffect, useRef, useTransition, FormEvent, MouseEvent } from "react";
import { 
  Play, 
  Pause, 
  Sparkles, 
  Sliders, 
  Volume2, 
  RefreshCw, 
  Music, 
  Layers, 
  HelpCircle, 
  Save, 
  FolderOpen, 
  AlertTriangle,
  Flame,
  Moon,
  Compass
} from "lucide-react";
import { DrumSequencer, MelodyStep, MusicScaleType, SynthPreset, MusicPreset } from "./types";
import { musicEngine, getFrequencyForDegree } from "./utils/audioEngine";
import { DEFAULT_PRESETS } from "./data/presetData";
import AudioVisualizer from "./components/AudioVisualizer";
import DrumSequencerGrid from "./components/DrumSequencerGrid";
import MelodySequencerGrid from "./components/MelodySequencerGrid";
import SynthControlPanel from "./components/SynthControlPanel";

export default function App() {
  // UI & Play State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.35); // default volume 35%
  const [isPending, startTransition] = useTransition();

  // Active track information
  const [trackTitle, setTrackTitle] = useState<string>("Neon Retro Wave");
  const [trackDescription, setTrackDescription] = useState<string>(
    "Alunan retro synthwave bergaya tahun 80-an dengan bassline gemuk dan tempo mantap, cocok untuk suasana berkendara malam hari."
  );
  const [isSimulated, setIsSimulated] = useState<boolean>(false);
  
  // Audio state parameters
  const [tempo, setTempo] = useState<number>(115);
  const [scale, setScale] = useState<MusicScaleType>("minor");
  const [rootNote, setRootNote] = useState<string>("A");
  
  const [synthPreset, setSynthPreset] = useState<SynthPreset>({
    oscillatorType: "sawtooth",
    attack: 0.1,
    decay: 0.2,
    sustain: 0.5,
    release: 0.4,
    filterCutoff: 1700,
    filterResonance: 3.0
  });

  const [drumSequencer, setDrumSequencer] = useState<DrumSequencer>({
    kick:  [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
    snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
    hihat: [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false],
    clap:  [false, false, false, false, false, false, false, false, false, false, false, false, true, false, false, true]
  });

  const [melodySequencer, setMelodySequencer] = useState<MelodyStep[]>([
    { step: 0, noteIndex: 0 },
    { step: 2, noteIndex: 2 },
    { step: 4, noteIndex: 4 },
    { step: 6, noteIndex: 3 },
    { step: 8, noteIndex: 7 },
    { step: 10, noteIndex: 4 },
    { step: 12, noteIndex: 3 },
    { step: 14, noteIndex: 2 }
  ]);

  // AI Prompt State
  const [promptInput, setPromptInput] = useState<string>("");
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Local Saving State
  const [savedTracks, setSavedTracks] = useState<{ id: string; title: string; date: string; data: MusicPreset }[]>([]);

  // Refs to allow the player clock callback to read fresh state without restarts
  const drumSequencerRef = useRef<DrumSequencer>(drumSequencer);
  const melodySequencerRef = useRef<MelodyStep[]>(melodySequencer);
  const synthPresetRef = useRef<SynthPreset>(synthPreset);
  const rootNoteRef = useRef<string>(rootNote);
  const scaleRef = useRef<MusicScaleType>(scale);
  const currentStepRef = useRef<number>(currentStep);

  // Keep references synced with local React state updates
  useEffect(() => { drumSequencerRef.current = drumSequencer; }, [drumSequencer]);
  useEffect(() => { melodySequencerRef.current = melodySequencer; }, [melodySequencer]);
  useEffect(() => { synthPresetRef.current = synthPreset; }, [synthPreset]);
  useEffect(() => { rootNoteRef.current = rootNote; }, [rootNote]);
  useEffect(() => { scaleRef.current = scale; }, [scale]);
  useEffect(() => { currentStepRef.current = currentStep; }, [currentStep]);

  // Check backend server config for Gemini availability
  useEffect(() => {
    fetch("/api/music/config")
      .then(res => res.json())
      .then(data => {
        setAiAvailable(data.aiAvailable);
      })
      .catch(() => {
        setAiAvailable(false);
      });
      
    // Load local saved tracks on startup
    try {
      const stored = localStorage.getItem("my_saved_tracks");
      if (stored) {
        setSavedTracks(JSON.parse(stored));
      }
    } catch (e) {
      console.warn("Could not read local tracks storage", e);
    }
  }, []);

  // Playback timer scheduling clock loop
  useEffect(() => {
    if (!isPlaying) return;

    // Calculate step interval in milliseconds
    // beat interval = 60000 / Tempo
    // 16th note step = beat interval / 4
    const initialIntervalMs = (60 * 1000) / (tempo * 4);
    
    let nextStepTime = Date.now();
    let timerId: any = null;

    const playStep = () => {
      const step = currentStepRef.current;
      
      // 1. Play active drum instruments
      const drums = drumSequencerRef.current;
      if (drums.kick && drums.kick[step]) {
        musicEngine.playKick();
      }
      if (drums.snare && drums.snare[step]) {
        musicEngine.playSnare();
      }
      if (drums.hihat && drums.hihat[step]) {
        musicEngine.playHihat();
      }
      if (drums.clap && drums.clap[step]) {
        musicEngine.playClap();
      }

      // 2. Play active melody synthesizer note
      const melody = melodySequencerRef.current;
      const noteAtStep = melody.find(item => item.step === step);
      if (noteAtStep) {
        const freq = getFrequencyForDegree(
          rootNoteRef.current,
          scaleRef.current,
          noteAtStep.noteIndex,
          0
        );
        musicEngine.playSynthNote(freq, synthPresetRef.current, (60 / tempo) * 0.9);
      }

      // Increment clock index (0-15 loop)
      const nextStep = (step + 1) % 16;
      setCurrentStep(nextStep);
    };

    // Stable drift-corrected scheduling loop using self-adjusting timeout offsets
    const runScheduler = () => {
      playStep();
      const intervalMs = (60 * 1000) / (tempo * 4);
      nextStepTime += intervalMs;
      
      const delay = Math.max(0, nextStepTime - Date.now());
      timerId = setTimeout(runScheduler, delay);
    };

    // Unleash the initial beat
    timerId = setTimeout(runScheduler, initialIntervalMs);

    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [isPlaying, tempo]);

  // Handle master volume adjustments via user slider
  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    musicEngine.setVolume(newVol);
  };

  // Toggle play-pause states
  const togglePlaySpace = () => {
    if (!isPlaying) {
      // Start context
      musicEngine.init();
      musicEngine.setVolume(volume);
    }
    setIsPlaying(!isPlaying);
  };

  // Preset button launcher helper
  const handleLoadPreset = (key: string, data: MusicPreset) => {
    setIsPlaying(false);
    setCurrentStep(0);
    
    // Smooth transition update
    setTrackTitle(data.title);
    setTrackDescription(data.description);
    setTempo(data.tempo);
    setScale(data.scale);
    setRootNote(data.rootNote);
    setSynthPreset(data.synthPreset);
    setDrumSequencer(data.drumSequencer);
    setMelodySequencer(data.melodySequencer);
    setIsSimulated(false);
    setAiError(null);
  };

  // Toggle individual drum grid triggers
  const handleDrumToggle = (instrument: keyof DrumSequencer, stepIndex: number) => {
    setDrumSequencer(prev => {
      const row = [...prev[instrument]];
      row[stepIndex] = !row[stepIndex];
      return { ...prev, [instrument]: row };
    });
  };

  // Clear drum sequencer row beats
  const handleClearDrum = () => {
    setDrumSequencer({
      kick: Array(16).fill(false),
      snare: Array(16).fill(false),
      hihat: Array(16).fill(false),
      clap: Array(16).fill(false)
    });
  };

  // Load standard quick rhythm grid presets
  const handleLoadDrumTemplate = (templateKey: "basic" | "trap" | "techno" | "minimal") => {
    if (templateKey === "techno") {
      setDrumSequencer({
        kick:  [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
        snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
        hihat: [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false],
        clap:  [false, false, false, false, false, false, false, false, false, false, false, false, true, false, false, true]
      });
    } else if (templateKey === "trap") {
      setDrumSequencer({
        kick:  [true, false, false, false, false, false, true, false, false, true, false, false, false, false, false, false],
        snare: [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
        hihat: [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true],
        clap:  [false, false, false, false, false, false, false, true, false, false, false, false, false, false, true, false]
      });
    } else if (templateKey === "minimal") {
      setDrumSequencer({
        kick:  [true, false, false, false, false, false, false, false, true, false, false, false, false, false, false, false],
        snare: [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
        hihat: [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false],
        clap:  [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false]
      });
    }
  };

  // Toggle melodic synthesizer notes trigger
  const handleMelodyToggle = (stepIdx: number, pitchIdx: number) => {
    setMelodySequencer(prev => {
      // Find if there is already a note on this exact step
      const hasNoteOnStep = prev.find(item => item.step === stepIdx);
      
      if (hasNoteOnStep) {
        if (hasNoteOnStep.noteIndex === pitchIdx) {
          // Double click same note: delete it
          return prev.filter(item => item.step !== stepIdx);
        } else {
          // Replace step with new pitch
          return prev.map(item => item.step === stepIdx ? { step: stepIdx, noteIndex: pitchIdx } : item);
        }
      } else {
        // Insert new note
        return [...prev, { step: stepIdx, noteIndex: pitchIdx }].sort((a, b) => a.step - b.step);
      }
    });
  };

  // Submit creative prompt to serve-side Gemini AI composer
  const handleGenerateAIComp = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!promptInput.trim()) return;

    setIsPlaying(false);
    setCurrentStep(0);
    setAiError(null);

    // Call transition wrapper as required
    startTransition(async () => {
      try {
        const response = await fetch("/api/music/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: promptInput.trim() })
        });
        
        if (!response.ok) {
          throw new Error("Gagal menghubungi server generator musik.");
        }
        
        const data = await response.json();
        
        if (data.error) {
          setAiError(data.error);
        }
        
        if (data.preset) {
          setTrackTitle(data.preset.title || "AI Improvisation");
          setTrackDescription(data.preset.description || "Sebuah aransemen unik dari prompt Anda.");
          setTempo(data.preset.tempo || 110);
          setScale(data.preset.scale || "minor");
          setRootNote(data.preset.rootNote || "C");
          setSynthPreset(data.preset.synthPreset);
          setDrumSequencer(data.preset.drumSequencer);
          setMelodySequencer(data.preset.melodySequencer || []);
          setIsSimulated(!!data.isSimulated);
          
          // Clear query
          setPromptInput("");
        }
      } catch (err: any) {
        console.error("AI Generation failed:", err);
        setAiError(err.message || "Terjadi kesalahan tidak dikenal saat menyusun musik.");
      }
    });
  };

  // Quick idea prompts loader
  const handleQuickIdea = (idea: string) => {
    setPromptInput(idea);
  };

  // Save Track inside browser local storage
  const handleSaveCurrentTrack = () => {
    const title = prompt("Beri nama aransemen musik Anda:", trackTitle);
    if (!title) return;

    const currentTrackConfig: MusicPreset = {
      title,
      description: `Disimpan secara lokal. Root: ${rootNote}, Skala: ${scale}, Tempo: ${tempo} BPM.`,
      tempo,
      scale,
      rootNote,
      synthPreset,
      drumSequencer,
      melodySequencer
    };

    const updatedTracks = [
      {
        id: Date.now().toString(),
        title,
        date: new Date().toLocaleDateString("id-ID"),
        data: currentTrackConfig
      },
      ...savedTracks
    ];

    setSavedTracks(updatedTracks);
    localStorage.setItem("my_saved_tracks", JSON.stringify(updatedTracks));
  };

  // Delete Track from local storage
  const handleDeleteSavedTrack = (id: string, e: MouseEvent) => {
    e.stopPropagation();
    const confirm = window.confirm("Hapus aransemen tersimpan ini?");
    if (!confirm) return;

    const filtered = savedTracks.filter(t => t.id !== id);
    setSavedTracks(filtered);
    localStorage.setItem("my_saved_tracks", JSON.stringify(filtered));
  };

  // Dynamic aesthetic theme color based on the loaded preset or settings
  const getThemeAccent = () => {
    if (scale === "phrygian") return "emerald"; // emerald synth
    if (scale === "major") return "violet";     // violet major
    if (scale === "pentatonic") return "rose";  // warm rose
    return "cyan"; // default cyan retro minor/chromatic
  };

  const activeTheme = getThemeAccent();

  return (
    <div className="min-h-screen bg-[#080808] text-[#E0D8D0] flex flex-col antialiased relative selection:bg-[#ff4e00]/30 selection:text-[#E0D8D0]">
      
      {/* Immersive Atmospheric Ambient Glows */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-5%] w-[600px] h-[600px] bg-[#ff4e00]/10 rounded-full mix-blend-screen opacity-10 blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] bg-[#3a1510]/15 rounded-full mix-blend-screen opacity-20 blur-[100px]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,#1a100a_0%,transparent_70%)] opacity-80"></div>
      </div>
      
      {/* Visual Header Banner */}
      <header className="relative z-20 border-b border-white/5 bg-[#080808]/70 backdrop-blur-md px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 sticky top-0">
        <div className="flex items-center space-x-3.5">
          <div className="relative flex items-center justify-center p-2 rounded-xl bg-gradient-to-br from-[#ff4e00] to-[#3a1510] shadow-lg shadow-[#ff4e00]/10 border border-white/10">
            <Music className="h-5 w-5 text-white animate-spin-slow" />
          </div>
          <div>
            <h1 className="font-sans text-lg font-bold tracking-tight text-white flex items-center gap-1.5 leading-none">
              VIBE.OS <span className="opacity-40 font-light font-sans">STUDIO</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#ff4e00]/10 border border-[#ff4e00]/20 text-[#ff4e00] font-mono tracking-widest uppercase">
                AI COMPOSER
              </span>
            </h1>
            <p className="font-mono text-[9px] text-[#E0D8D0]/50 mt-1 uppercase tracking-wider">
              Gubah Beat, Sintesis Melodi, & Aransemen Kreatif Instan
            </p>
          </div>
        </div>

        {/* Global Track Player Bar */}
        <div className="flex items-center gap-4 bg-white/5 p-2 rounded-2xl border border-white/10 w-full sm:w-auto overflow-hidden backdrop-blur-md">
          {/* Main Play / Pause */}
          <button
            onClick={togglePlaySpace}
            className={`
              h-9 w-9 rounded-xl flex items-center justify-center transition active:scale-95 duration-100 cursor-pointer text-white
              ${isPlaying 
                ? "bg-[#ff4e00] shadow-lg shadow-[#ff4e00]/20 text-black hover:brightness-110" 
                : "bg-white/10 hover:bg-white/15 shadow-md border border-white/5 text-[#E0D8D0]"
              }
            `}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current text-white" />
            ) : (
              <Play className="h-4 w-4 fill-current ml-0.5 text-white" />
            )}
          </button>

          {/* Master Volume */}
          <div className="flex items-center space-x-2.5 px-1 min-w-[130px] flex-1 sm:flex-initial">
            <Volume2 className="h-4 w-4 text-[#E0D8D0]/60" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              id="volume_slider"
              value={volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              className="h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#ff4e00] flex-1"
              title="Volume Master"
            />
            <span className="font-mono text-[10px] text-[#E0D8D0]/80 w-8 text-right font-medium">
              {Math.round(volume * 100)}%
            </span>
          </div>

          <div className="h-5 w-[1px] bg-white/10 hidden md:block" />

          {/* Info Status Track badge */}
          <div className="hidden md:flex flex-col text-right pr-1">
            <span className="text-[10px] font-mono font-bold text-[#ff4e00] uppercase tracking-wider">
              {isPlaying ? `STEP ${String(currentStep + 1).padStart(2, '0')}` : "PLAYBACK IDLE"}
            </span>
            <span className="text-[9px] text-[#E0D8D0]/40">
              {tempo} BPM / Key {rootNote} {scale}
            </span>
          </div>
        </div>
      </header>

      {/* Main Container Studio */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Generator & Control Tower (4 columns) */}
        <section className="lg:col-span-4 space-y-6">
          
          {/* AI Generator Box */}
          <div className="rounded-[32px] border border-white/10 bg-white/5 p-6 backdrop-blur-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-sans text-sm font-semibold text-white">
                <Sparkles className="h-4 w-4 text-[#ff4e00] animate-pulse" />
                Dikte Musik Baru (AI Composer)
              </h2>
              {aiAvailable === false && (
                <span className="text-[8px] px-1.5 py-0.5 rounded border border-rose-950 bg-red-950/20 text-rose-400 font-mono uppercase font-semibold">
                  Offline Mode
                </span>
              )}
            </div>

            <p className="text-[#E0D8D0]/60 text-xs leading-relaxed">
              Ketik deskripsi lagu impian Anda (genre, instrumen, tempo, dll). Gemini akan menerjemahkannya menjadi synthesizer utuh!
            </p>

            <form onSubmit={handleGenerateAIComp} className="space-y-4">
              <div className="relative">
                <textarea
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="Contoh: Lagu cyberpunk tembakan bass cepat sawtooth, ritem dramatik hi-hat gila..."
                  id="composer_prompt_input"
                  className="w-full h-20 rounded-xl bg-neutral-950/80 text-[#E0D8D0] placeholder-neutral-600 border border-white/10 p-3.5 text-xs outline-none focus:border-[#ff4e00]/60 focus:ring-1 focus:ring-[#ff4e00]/10 resize-none"
                />
              </div>

              {aiError && (
                <div className="flex items-start gap-2 text-[11px] p-3 rounded-lg border border-[#ff4e00]/25 bg-[#3a1510]/50 text-[#ff4e00]">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isPending || !promptInput.trim()}
                className={`
                  w-full font-bold flex items-center justify-center gap-2 rounded-xl text-xs py-3 tracking-wider uppercase shadow-lg transition
                  ${isPending || !promptInput.trim()
                    ? "bg-white/5 text-[#E0D8D0]/30 border border-white/5 cursor-not-allowed"
                    : "bg-gradient-to-r from-[#ff4e00] to-[#ea580c] hover:brightness-110 active:scale-98 text-white shadow-lg shadow-orange-950/30"
                  }
                `}
              >
                {isPending ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    Menyusun Musik...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Susun Musik Otomatis
                  </>
                )}
              </button>
            </form>

            {/* Quick Idea Suggestion Pills */}
            <div className="pt-2 border-t border-white/5 space-y-2">
              <span className="text-[9px] font-mono font-bold text-[#E0D8D0]/40 uppercase tracking-widest flex items-center gap-1">
                <Compass className="h-3 w-3" /> Ide Inspirasi Instan:
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => handleQuickIdea("Lagu sedih ambient malam sunyi dengan synth hangat")}
                  className="text-[10px] bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 text-[#E0D8D0]/85 font-medium px-2 py-1 rounded-lg transition"
                >
                  Ambient Malam
                </button>
                <button
                  onClick={() => handleQuickIdea("Musik lofi pagi hari santai akustik tempo lambat")}
                  className="text-[10px] bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 text-[#E0D8D0]/85 font-medium px-2 py-1 rounded-lg transition"
                >
                  Lofi Santai
                </button>
                <button
                  onClick={() => handleQuickIdea("Cyberpunk industrial dengan bass sawtooth bergetar keras")}
                  className="text-[10px] bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 text-[#E0D8D0]/85 font-medium px-2 py-1 rounded-lg transition"
                >
                  Cyberpunk Bass
                </button>
                <button
                  onClick={() => handleQuickIdea("Retro chiptune 8-bit game nintendo melompat ceria")}
                  className="text-[10px] bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 text-[#E0D8D0]/85 font-medium px-2 py-1 rounded-lg transition"
                >
                  Game 8-Bit
                </button>
              </div>
            </div>
          </div>

          {/* Synth Control Tower Sliders */}
          <SynthControlPanel
            preset={synthPreset}
            rootNote={rootNote}
            scale={scale}
            tempo={tempo}
            onPresetChange={(updated) => setSynthPreset(prev => ({ ...prev, ...updated }))}
            onRootNoteChange={setRootNote}
            onScaleChange={setScale}
            onTempoChange={setTempo}
          />
          
        </section>

        {/* Right Side: Visualiser, Current Presets & Sequencer Workspaces (8 columns) */}
        <section className="lg:col-span-8 space-y-6">
          
          {/* Active Canvas Track Info Card */}
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/20 p-5 backdrop-blur-xl relative overflow-hidden flex flex-col md:flex-row items-stretch gap-5">
            
            {/* Visualizer segment */}
            <div className="flex-1 space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h2 className="font-sans text-xl font-bold tracking-tight text-white capitalize">
                    {trackTitle}
                  </h2>
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-mono uppercase font-bold
                    ${isSimulated 
                      ? "bg-amber-950/40 border border-amber-900/60 text-amber-400" 
                      : "bg-cyan-950/40 border border-cyan-900/60 text-cyan-400"
                    }
                  `}>
                    {isSimulated ? "Mode Lokal (Offline)" : "Gemini Composer Active"}
                  </span>
                </div>
                
                <p className="text-slate-400 text-xs leading-relaxed max-w-xl">
                  {trackDescription}
                </p>
              </div>

              {/* Real-time Oscilloscope Canvas Visualizer */}
              <AudioVisualizer isPlaying={isPlaying} themeColor={activeTheme} />
            </div>

            {/* Quick Presets & Local Slots Selector Column */}
            <div className="md:w-60 shrink-0 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-5 flex flex-col justify-between space-y-4">
              
              {/* Studio Key Preset select */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono font-bold text-[#E0D8D0]/40 uppercase tracking-widest flex items-center gap-1">
                  <Layers className="h-3 w-3" /> Preset Studio Bawaan:
                </span>
                
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => handleLoadPreset("synthwave", DEFAULT_PRESETS.synthwave)}
                    className="p-2 text-center rounded-xl bg-neutral-950/60 hover:bg-white/5 border border-white/5 text-[10px] font-bold font-mono text-[#ff4e00] hover:text-white transition duration-150"
                  >
                    Retro Wave
                  </button>
                  <button
                    onClick={() => handleLoadPreset("cyberpunk", DEFAULT_PRESETS.cyberpunk)}
                    className="p-2 text-center rounded-xl bg-neutral-950/60 hover:bg-white/5 border border-white/5 text-[10px] font-bold font-mono text-orange-400 hover:text-white transition duration-150"
                  >
                    Cyber Synth
                  </button>
                  <button
                    onClick={() => handleLoadPreset("ambient", DEFAULT_PRESETS.ambient)}
                    className="p-2 text-center rounded-xl bg-neutral-950/60 hover:bg-white/5 border border-white/5 text-[10px] font-bold font-mono text-white/80 hover:text-white transition duration-150"
                  >
                    Ambient Bed
                  </button>
                  <button
                    onClick={() => handleLoadPreset("chiptune", DEFAULT_PRESETS.chiptune)}
                    className="p-2 text-center rounded-xl bg-neutral-950/60 hover:bg-white/5 border border-white/5 text-[10px] font-bold font-mono text-yellow-500 hover:text-white transition duration-150"
                  >
                    Retro Arcade
                  </button>
                </div>
              </div>

              {/* Saved Slots list */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-[#E0D8D0]/40 uppercase tracking-widest flex items-center gap-1">
                    <Save className="h-3 w-3" /> Aransemen Tersimpan:
                  </span>
                  <button
                    onClick={handleSaveCurrentTrack}
                    className="text-[9px] text-[#ff4e00] hover:text-[#ff6a20] underline font-semibold transition"
                    title="Simpan aransemen saat ini"
                  >
                    Simpan Baru
                  </button>
                </div>

                {savedTracks.length === 0 ? (
                  <span className="text-[9px] text-[#E0D8D0]/40 block italic">Belum ada lagu disimpan.</span>
                ) : (
                  <div className="max-h-24 overflow-y-auto space-y-1 pr-1.5 select-none scrollbar-thin">
                    {savedTracks.map((track) => (
                      <div
                        key={track.id}
                        onClick={() => handleLoadPreset(track.id, track.data)}
                        className="flex items-center justify-between p-1.5 rounded-xl bg-neutral-950/40 border border-white/5 hover:border-white/10 text-[9px] font-mono cursor-pointer transition"
                      >
                        <span className="text-[#E0D8D0]/80 font-bold truncate max-w-[120px]" title={track.title}>
                           {track.title}
                        </span>
                        <div className="flex items-center space-x-1 shrink-0">
                          <span className="text-[8px] text-[#E0D8D0]/40">{track.date}</span>
                          <button
                            onClick={(e) => handleDeleteSavedTrack(track.id, e)}
                            className="text-[#E0D8D0]/40 hover:text-rose-400 p-0.5 rounded transition"
                            title="Hapus"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

          </div>

          {/* Core Sequencing Grids */}
          <div className="space-y-6">
            
            {/* Drum Sequencer workspace */}
            <DrumSequencerGrid
              drumSequencer={drumSequencer}
              currentStep={currentStep}
              isPlaying={isPlaying}
              onStepToggle={handleDrumToggle}
              onClearSequencer={handleClearDrum}
              onLoadTemplate={handleLoadDrumTemplate}
            />

            {/* Melody Sequencer workspace */}
            <MelodySequencerGrid
               melodySequencer={melodySequencer}
              currentStep={currentStep}
              isPlaying={isPlaying}
              scale={scale}
              rootNote={rootNote}
              synthPreset={synthPreset}
              onMelodyToggle={handleMelodyToggle}
              onClearMelody={() => setMelodySequencer([])}
            />

          </div>

          {/* Quick Help Guide */}
          <div className="rounded-[32px] border border-white/5 bg-white/5 p-6 text-[#E0D8D0]/60 text-[11px] space-y-2 backdrop-blur-2xl">
            <h4 className="font-bold text-white flex items-center gap-1.5">
              <HelpCircle className="h-3.5 w-3.5 text-[#ff4e00]" /> Panduan Pintar Studio:
            </h4>
            <ul className="list-disc pl-4 space-y-1.5 italic leading-relaxed text-[#E0D8D0]/70">
              <li>Tekan tombol **Play (Ketukan)** di sudut kanan atas untuk meluncurkan sirkuit sequencer musik secara langsung.</li>
              <li>Tarik slider **Karakter Suara** untuk menguji frekuensi Cutoff, filter Resonance, dan amplifikasi amplop ADSR.</li>
              <li>Manfaatkan **AI Composer** di bagian kiri untuk mencetuskan aransemen parameter murni bertenaga Gemini secara instan dari bahasa alami.</li>
            </ul>
          </div>

        </section>

      </main>

      {/* Retro Bottom Info Credits */}
      <footer className="relative z-10 border-t border-white/5 bg-[#080808]/80 backdrop-blur-md py-4 text-center text-[9px] text-[#E0D8D0]/30 font-mono tracking-widest mt-auto">
        VIBE.OS MUSIC GENERATOR STUDIO &copy; {new Date().getFullYear()} &bull; POWERED BY GOOGLE DEEPMIND GEMINI AI
      </footer>

    </div>
  );
}
