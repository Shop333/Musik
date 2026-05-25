import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy GoogleGenAI initialization helper
let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY is not configured yet. Please configure it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// REST API for checking API Key availability
app.get("/api/music/config", (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const isAvailable = !!apiKey && apiKey !== "MY_GEMINI_API_KEY";
  res.json({ aiAvailable: isAvailable });
});

// Sound / Preset fallbacks in case AI is not configured or fails
const PRESETS_FALLBACK: Record<string, any> = {
  neon: {
    title: "Neon Wave",
    description: "Alunan retro synthwave dengan bassline gemuk dan hi-hat yang riuh, pas untuk suasana malam kota futuristik.",
    tempo: 120,
    scale: "minor",
    rootNote: "A",
    synthPreset: {
      oscillatorType: "sawtooth",
      attack: 0.08,
      decay: 0.15,
      sustain: 0.6,
      release: 0.4,
      filterCutoff: 1800,
      filterResonance: 3.5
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
  cyber: {
    title: "Cyberpunk Cyber-Drive",
    description: "Ketukan drum yang cepat dipadukan dengan synthesizer sawtooth yang tajam untuk memberikan getaran distopia industri fiksi ilmiah.",
    tempo: 140,
    scale: "phrygian",
    rootNote: "F",
    synthPreset: {
      oscillatorType: "square",
      attack: 0.01,
      decay: 0.2,
      sustain: 0.4,
      release: 0.2,
      filterCutoff: 1200,
      filterResonance: 8.0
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
      { step: 4, noteIndex: 5 },
      { step: 6, noteIndex: 4 },
      { step: 8, noteIndex: 1 },
      { step: 9, noteIndex: 0 },
      { step: 12, noteIndex: 3 },
      { step: 14, noteIndex: 4 }
    ]
  },
  ambient: {
    title: "Zion Eternal",
    description: "Melodi mengambang dengan suara hangat dan tempo tenang, ideal untuk meditasi mendalam atau relaksasi galaktis.",
    tempo: 80,
    scale: "pentatonic",
    rootNote: "E",
    synthPreset: {
      oscillatorType: "triangle",
      attack: 0.5,
      decay: 0.8,
      sustain: 0.8,
      release: 1.2,
      filterCutoff: 900,
      filterResonance: 1.5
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
  arcade: {
    title: "Chiptune Level Up",
    description: "Suara retro game 8-bit yang ceria penuh nostalgia, dengan aransemen musik melompat bertenaga dan tempo cepat.",
    tempo: 130,
    scale: "major",
    rootNote: "C",
    synthPreset: {
      oscillatorType: "square",
      attack: 0.02,
      decay: 0.1,
      sustain: 0.5,
      release: 0.15,
      filterCutoff: 3000,
      filterResonance: 0.5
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
      { step: 5, noteIndex: 0 },
      { step: 8, noteIndex: 7 },
      { step: 10, noteIndex: 7 },
      { step: 12, noteIndex: 4 },
      { step: 14, noteIndex: 9 }
    ]
  }
};

// POST Endpoint: Generate customized music parameters based on user's prompt
app.post("/api/music/generate", async (req, res) => {
  const { prompt } = req.body;

  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "Prompt musik harus diisi." });
  }

  // Support local key inspection
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    // Return a random preset fallback with modified title based on prompt if AI not configured
    console.log("GEMINI_API_KEY not configured. Falling back to simulated music synthesis creation.");
    const presetsKeys = Object.keys(PRESETS_FALLBACK);
    const randomPresetKey = presetsKeys[Math.floor(Math.random() * presetsKeys.length)];
    const basePreset = JSON.parse(JSON.stringify(PRESETS_FALLBACK[randomPresetKey]));
    basePreset.title = `Simulasi: ${prompt.slice(0, 20)}...`;
    basePreset.description = `[Mode Offline] Prompt Anda '${prompt}' disimulasikan menggunakan preset dasar '${basePreset.title}'. Konfigurasikan API Key untuk kecerdasan tak terbatas!`;
    return res.json({ preset: basePreset, isSimulated: true });
  }

  try {
    const ai = getGenAI();

    const systemInstruction = `You are an elite, creative, mathematical music synthesist, sound designer, and professional music composer.
Translate the user's creative music prompt into a complete music configuration JSON.
The user might write in Indonesian or English (e.g., 'lagu sedih santai malam hari', 'cyberpunki bass bertenaga', 'retro game arcade', 'lofi pagi hari').
You must carefully tailor the tempo, scale, rootNote, synthesizer ADSR envelope, filter cutoff, filter resonance, drum patterns, and a custom 16-step melody reflecting the vibe.

Your output must follow this strict response schema.

Parameters rules:
- title: an artistic, inspiring name for the music.
- description: write an elegant description in Indonesian detailing the visual aesthetic, choice of instruments, and frequency elements.
- tempo: integer between 60-180.
- scale: one of "minor", "major", "pentatonic", "phrygian", "chromatic".
- rootNote: one of C, C#, D, D#, E, F, F#, G, G#, A, A#, B.
- synthPreset.oscillatorType: one of "sine", "triangle", "sawtooth", "square". Sawtooth/Square is good for energetic or retro, sine/triangle for ambient or lofi.
- synthPreset.attack: number (0.01 to 0.8s) for notes build up.
- synthPreset.decay: number (0.05 to 1.0s).
- synthPreset.sustain: number (0.1 to 1.0).
- synthPreset.release: number (0.1 to 1.5s).
- synthPreset.filterCutoff: integer range 150 to 4500 Hz (lower cutoff means warmer, darker sound).
- synthPreset.filterResonance: number range 0.1 to 12.0.
- drumSequencer: must have kick, snare, hihat, clap arrays. Each array MUST contain exactly 16 booleans. Ensure the drums form an rhythmically coherent pattern.
- melodySequencer: array of objects { step: integer (0-15), noteIndex: integer (0-7 representing scale degree index matching the scale, e.g. 0 is root note, 4 is fifth, 7 is octave) }. Provide a gorgeous, non-random catch melodious pattern of notes. Specify a max of 1 note per step. Do not exceed 16 items. Make it catchy!`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Generate a music configuration for current prompt: "${prompt}"`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Track title" },
            description: { type: Type.STRING, description: "Indonesian track description" },
            tempo: { type: Type.INTEGER, description: "BPM 60-180" },
            scale: { type: Type.STRING, enum: ["minor", "major", "pentatonic", "phrygian", "chromatic"] },
            rootNote: { type: Type.STRING, enum: ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] },
            synthPreset: {
              type: Type.OBJECT,
              properties: {
                oscillatorType: { type: Type.STRING, enum: ["sine", "triangle", "sawtooth", "square"] },
                attack: { type: Type.NUMBER },
                decay: { type: Type.NUMBER },
                sustain: { type: Type.NUMBER },
                release: { type: Type.NUMBER },
                filterCutoff: { type: Type.INTEGER },
                filterResonance: { type: Type.NUMBER }
              },
              required: ["oscillatorType", "attack", "decay", "sustain", "release", "filterCutoff", "filterResonance"]
            },
            drumSequencer: {
              type: Type.OBJECT,
              properties: {
                kick: { type: Type.ARRAY, items: { type: Type.BOOLEAN } },
                snare: { type: Type.ARRAY, items: { type: Type.BOOLEAN } },
                hihat: { type: Type.ARRAY, items: { type: Type.BOOLEAN } },
                clap: { type: Type.ARRAY, items: { type: Type.BOOLEAN } }
              },
              required: ["kick", "snare", "hihat", "clap"]
            },
            melodySequencer: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  step: { type: Type.INTEGER },
                  noteIndex: { type: Type.INTEGER }
                },
                required: ["step", "noteIndex"]
              }
            }
          },
          required: ["title", "description", "tempo", "scale", "rootNote", "synthPreset", "drumSequencer", "melodySequencer"]
        }
      }
    });

    const presetText = response.text;
    if (!presetText) {
      throw new Error("Tidak mendapat respons yang valid dari Gemini AI.");
    }

    const preset = JSON.parse(presetText.trim());
    return res.json({ preset, isSimulated: false });
  } catch (error: any) {
    console.error("Gemini Music Generation Error:", error);
    // Fall back graciously so the flow never breaks for the user
    const presetsKeys = Object.keys(PRESETS_FALLBACK);
    const randomPresetKey = presetsKeys[Math.floor(Math.random() * presetsKeys.length)];
    const basePreset = JSON.parse(JSON.stringify(PRESETS_FALLBACK[randomPresetKey]));
    basePreset.title = `Gagal AI: ${prompt.slice(0, 15)}...`;
    basePreset.description = `[Mode Cadangan] Penyusunan lagu terganggu (${error.message || "kesalahan tidak dikenal"}), sehingga kami mengaktifkan preset cadangan yang disesuaikan secara otomatis.`;
    return res.json({ preset: basePreset, isSimulated: true, error: error.message });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server music running on http://localhost:${PORT}`);
  });
}

startServer();
