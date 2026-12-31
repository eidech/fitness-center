"use client";

import React, { useEffect, useState } from "react";
import { Timer, RotateCcw, SkipForward } from "lucide-react";

export function RestTimerBar({
  defaultSeconds = 90,
  triggerKey,
}: {
  defaultSeconds?: number;
  triggerKey?: number;
}) {
  const [secondsLeft, setSecondsLeft] = useState(defaultSeconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (triggerKey && triggerKey > 0) {
      setSecondsLeft(defaultSeconds);
      setRunning(true);
    }
  }, [triggerKey, defaultSeconds]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="fixed bottom-16 md:bottom-5 left-4 right-4 md:left-[264px] md:right-6 z-20 max-w-xl mx-auto">
      <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-on-surface text-on-primary shadow-lg">
        <div className="flex items-center gap-2.5">
          <Timer className="w-4 h-4 text-on-primary-container" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-on-primary/70 font-semibold">
              Rest Timer (Min {defaultSeconds}s)
            </div>
            <div className="font-mono-tabular text-lg font-semibold leading-tight">
              {mins}:{secs}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSecondsLeft((s) => Math.max(0, s - 15))}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-mono-tabular"
          >
            -15s
          </button>
          <button
            type="button"
            onClick={() => setSecondsLeft((s) => s + 15)}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-mono-tabular"
          >
            +15s
          </button>
          <button
            type="button"
            onClick={() => {
              setSecondsLeft(defaultSeconds);
              setRunning((r) => !r);
            }}
            className="p-2 rounded-lg bg-primary-container hover:bg-primary text-xs font-semibold"
            aria-label={running ? "Reset rest timer" : "Start rest timer"}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(0);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Skip</span>
          </button>
        </div>
      </div>
    </div>
  );
}
