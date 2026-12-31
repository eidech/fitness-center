"use client";

import React, { useState } from "react";
import { HelpCircle, X } from "lucide-react";
import {
  STRENGTH_EFFORT_OPTIONS,
  CARDIO_EFFORT_OPTIONS,
  isEffortAboveCap,
} from "@/lib/effort";

export function EffortPicker({
  mode,
  valueRpe,
  maxRpe = 7.5,
  onChange,
}: {
  mode: "strength" | "cardio";
  valueRpe: number;
  maxRpe?: number;
  onChange: (rpe: number) => void;
}) {
  const [showGuide, setShowGuide] = useState(false);

  const options = mode === "strength" ? STRENGTH_EFFORT_OPTIONS : CARDIO_EFFORT_OPTIONS;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
          {mode === "strength" ? "Effort (Reps Left in Tank)" : "Talk-Test Effort"}
        </span>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex items-center gap-1 text-xs font-medium text-tertiary hover:underline"
          aria-label="Effort guide"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Guide</span>
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {options.map((opt) => {
          const selected = Math.abs(valueRpe - opt.rpe) < 0.35;
          const aboveCap = isEffortAboveCap(opt.rpe, maxRpe);

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.rpe)}
              className={`flex flex-col items-center justify-center px-2 py-2 rounded-xl border text-center transition-all min-h-[48px] ${
                selected
                  ? aboveCap
                    ? "bg-warning-container border-warning text-on-warning-container font-semibold"
                    : "bg-primary text-on-primary border-primary font-semibold"
                  : aboveCap
                  ? "bg-warning-container/35 border-warning/30 text-warning hover:bg-warning-container/60"
                  : "bg-surface-card border-outline-variant text-on-surface hover:bg-surface-low"
              }`}
            >
              <span className="text-xs leading-tight font-semibold">{opt.shortLabel}</span>
              <span
                className={`text-[10px] leading-tight mt-0.5 ${
                  selected && !aboveCap ? "text-on-primary/80" : "text-secondary"
                }`}
              >
                {opt.subLabel}
              </span>
            </button>
          );
        })}
      </div>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="bg-surface-card rounded-2xl border border-outline-variant max-w-md w-full p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">
                {mode === "strength" ? "Reps Left in the Tank Guide" : "Cardio Talk-Test Guide"}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg hover:bg-surface-low text-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-on-surface-variant">
              Keeping 2+ clean reps in the tank avoids grinding reps and breath-holding
              (Valsalva), which keeps blood pressure spikes low while still building muscle.
            </p>
            <div className="space-y-2">
              {mode === "strength"
                ? STRENGTH_EFFORT_OPTIONS.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-surface-low text-xs"
                    >
                      <div>
                        <div className="font-semibold text-on-surface">
                          {o.shortLabel} · {o.subLabel}
                        </div>
                        <div className="text-on-surface-variant mt-0.5">
                          {o.feelDescription}
                        </div>
                      </div>
                      <span className="font-mono-tabular text-[11px] text-secondary shrink-0">
                        RPE {o.rpe}
                      </span>
                    </div>
                  ))
                : CARDIO_EFFORT_OPTIONS.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-surface-low text-xs"
                    >
                      <div>
                        <div className="font-semibold text-on-surface">
                          {o.shortLabel} · {o.subLabel}
                        </div>
                        <div className="text-on-surface-variant mt-0.5">{o.talkTest}</div>
                      </div>
                      <span className="font-mono-tabular text-[11px] text-secondary shrink-0">
                        RPE {o.rpe}
                      </span>
                    </div>
                  ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
