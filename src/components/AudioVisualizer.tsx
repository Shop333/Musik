import { useEffect, useRef } from "react";
import { musicEngine } from "../utils/audioEngine";

interface VisualizerProps {
  isPlaying: boolean;
  themeColor?: string; // e.g. cyan, emerald, purple, orange
}

export default function AudioVisualizer({ isPlaying, themeColor = "cyan" }: VisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set high-resolution scaling for retina displays if needed
    const resizeCanvas = () => {
      canvas.width = canvas.parentElement?.clientWidth || 600;
      canvas.height = 110;
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const bufferLength = musicEngine.analyser ? musicEngine.analyser.frequencyBinCount : 128;
    const dataArray = new Uint8Array(bufferLength);

    // Map theme colors to CSS glow gradients
    let primaryGlow = "#ff4e00"; // vibe orange
    let secondaryGlow = "#ea580c"; // bright orange
    if (themeColor === "violet" || themeColor === "purple") {
      primaryGlow = "#8b5cf6";
      secondaryGlow = "#ec4899";
    } else if (themeColor === "emerald") {
      primaryGlow = "#10b981";
      secondaryGlow = "#06b6d4";
    } else if (themeColor === "rose") {
      primaryGlow = "#f43f5e";
      secondaryGlow = "#e11d48";
    } else if (themeColor === "cyan") {
      primaryGlow = "#ff4e00";
      secondaryGlow = "#3a1510";
    }

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);

      const width = canvas.width;
      const height = canvas.height;

      // Draw faint translucent background trail to make the waves glow gracefully
      ctx.fillStyle = "rgba(10, 10, 18, 0.15)";
      ctx.fillRect(0, 0, width, height);

      // If audio engine has not started or isn't playing, draw a slow wave animation
      if (!musicEngine.analyser || !isPlaying) {
        ctx.beginPath();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = themeColor === "violet" ? "rgba(139, 92, 246, 0.35)" : themeColor === "emerald" ? "rgba(16, 185, 129, 0.35)" : "rgba(255, 78, 0, 0.35)";
        
        const now = Date.now() * 0.0035;
        for (let i = 0; i < width; i++) {
          const x = i;
          const y = height / 2 + Math.sin(i * 0.015 + now) * 4 * Math.sin(i * 0.003);
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
        return;
      }

      // Read real-time analyser data
      musicEngine.analyser.getByteTimeDomainData(dataArray);

      // Draw oscilloscope sound waves
      ctx.beginPath();
      ctx.lineWidth = 3;
      
      // Shadow glow effect
      ctx.shadowBlur = 12;
      ctx.shadowColor = primaryGlow;

      // Color gradient
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, primaryGlow);
      gradient.addColorStop(0.5, secondaryGlow);
      gradient.addColorStop(1, primaryGlow);
      ctx.strokeStyle = gradient;

      const sliceWidth = width / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0; // Normalized wave values
        const y = (v * height) / 2;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }

        x += sliceWidth;
      }

      ctx.lineTo(width, height / 2);
      ctx.stroke();

      // Reset shadows for next frame draw actions
      ctx.shadowBlur = 0;

      // Alternatingly draw subtle retro frequency bars on the bottom edge
      const freqArray = new Uint8Array(bufferLength);
      musicEngine.analyser.getByteFrequencyData(freqArray);
      
      const barWidth = (width / (bufferLength * 0.65));
      let barX = 0;
      ctx.fillStyle = themeColor === "violet" ? "rgba(139, 92, 246, 0.08)" : themeColor === "emerald" ? "rgba(16, 185, 129, 0.08)" : "rgba(255, 78, 0, 0.08)";
      
      for (let i = 0; i < bufferLength * 0.65; i++) {
        const barHeight = (freqArray[i] / 255) * height * 0.45;
        ctx.fillRect(barX, height - barHeight, barWidth - 1, barHeight);
        barX += barWidth;
      }
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [isPlaying, themeColor]);

  return (
    <div className="relative w-full rounded-[24px] overflow-hidden border border-white/10 bg-white/5 py-1 px-3 backdrop-blur-xl">
      <div className="absolute top-2.5 left-4 flex items-center space-x-1.5 z-10">
        <span className={`h-1.5 w-1.5 rounded-full ${isPlaying ? "bg-[#ff4e00] animate-pulse" : "bg-slate-600"}`} />
        <span className="font-mono text-[9px] tracking-widest text-[#E0D8D0]/60 capitalize uppercase">
          {isPlaying ? "LIVE ANALYSER ACTIVE" : "ENGINE IDLE"}
        </span>
      </div>
      <canvas ref={canvasRef} className="block w-full" />
    </div>
  );
}
