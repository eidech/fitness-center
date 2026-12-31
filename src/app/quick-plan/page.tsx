"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Play, RefreshCw, Clock, Target, ArrowLeftRight } from "lucide-react";
import { calculateTimeBudget, DEFAULT_BP_SAFE_GUARDRAILS } from "@/lib/guardrails";
import { formatStrengthEffort } from "@/lib/effort";
import { SafetyVerifiedBadge, GuardrailBanner } from "@/components/SafetyBadge";
import type { QuickPlanResponse } from "@/lib/quick-plan";

const DURATION_PRESETS = [30, 45, 60, 75];
const FOCUS_OPTIONS: Array<{ id: "auto" | "upper" | "lower" | "cardio"; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "upper", label: "Upper" },
  { id: "lower", label: "Lower" },
  { id: "cardio", label: "Cardio" },
];
const READINESS_OPTIONS: Array<{ id: "fresh" | "normal" | "low"; label: string }> = [
  { id: "fresh", label: "Fresh" },
  { id: "normal", label: "Normal" },
  { id: "low", label: "Low" },
];

export default function QuickPlanPage() {
  const router = useRouter();
  const [duration, setDuration] = useState(45);
  const [focus, setFocus] = useState<"auto" | "upper" | "lower" | "cardio">("auto");
  const [readiness, setReadiness] = useState<"fresh" | "normal" | "low">("normal");
  const [primaryGoal, setPrimaryGoal] = useState<"hypertrophy" | "strength" | "endurance" | "longevity">("hypertrophy");
  const [guardrailCue, setGuardrailCue] = useState(DEFAULT_BP_SAFE_GUARDRAILS.mandatoryWorkoutCue);
  const [minRest, setMinRest] = useState(DEFAULT_BP_SAFE_GUARDRAILS.minRestSeconds);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QuickPlanResponse | null>(null);

  const liveBudget = calculateTimeBudget(
    duration,
    minRest,
    focus !== "cardio" && duration >= 45
  );

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/profile");
        if (res.ok) {
          const data = await res.json();
          if (data.profile?.primaryGoal) setPrimaryGoal(data.profile.primaryGoal);
          if (data.profile?.guardrails?.mandatoryWorkoutCue) {
            setGuardrailCue(data.profile.guardrails.mandatoryWorkoutCue);
          }
          if (data.profile?.guardrails?.minRestSeconds) {
            setMinRest(data.profile.guardrails.minRestSeconds);
          }
        }
      } catch {
        // Keep defaults
      }
    })();
  }, []);

  async function runGenerator() {
    setLoading(true);
    try {
      const res = await fetch("/api/quick-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationMinutes: duration,
          focus,
          readiness,
          primaryGoal,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as QuickPlanResponse;
        setResult(data);
      }
    } finally {
      setLoading(false);
    }
  }

  function startGeneratedWorkout() {
    if (!result) return;
    window.sessionStorage.setItem("fc_active_quick_plan", JSON.stringify(result.workout));
    router.push("/workout?from=quick-plan");
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-tint text-primary text-xs font-semibold">
          <Target className="w-3.5 h-3.5" />
          <span>Goal: {primaryGoal[0].toUpperCase() + primaryGoal.slice(1)}</span>
        </div>
        <h1 className="font-display font-bold text-2xl md:text-3xl tracking-tight">
          Plan Today&apos;s Workout
        </h1>
        <p className="text-sm text-on-surface-variant">
          Pick your available time at the gym—Gemini proposes a session and our deterministic guardrail engine verifies every set.
        </p>
      </div>

      {/* Time Budget Picker (15-min increments) */}
      <div className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Available Time (15-min steps)
            </span>
            <span className="font-mono-tabular text-lg font-bold text-primary">
              {duration} min
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {DURATION_PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDuration(m)}
                className={`py-2.5 rounded-xl font-mono-tabular text-sm font-semibold border transition-colors ${
                  duration === m
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-low border-outline-variant text-on-surface hover:bg-surface-mid"
                }`}
              >
                {m}m
              </button>
            ))}
          </div>

          <input
            type="range"
            min={15}
            max={90}
            step={15}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="w-full accent-primary cursor-pointer"
            aria-label="Workout duration in 15 minute increments"
          />

          <div className="flex items-center justify-between text-xs text-on-surface-variant font-mono-tabular">
            <span>15m</span>
            <span className="font-sans font-medium text-on-surface">{liveBudget.summary}</span>
            <span>90m</span>
          </div>
        </div>

        {/* Focus & Readiness 1-Tap Chips */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-outline-variant">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Focus
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {FOCUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFocus(opt.id)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    focus === opt.id
                      ? "bg-primary-tint border-primary text-primary"
                      : "bg-surface-card border-outline-variant text-secondary hover:bg-surface-low"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Readiness
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {READINESS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReadiness(opt.id)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    readiness === opt.id
                      ? "bg-primary-tint border-primary text-primary"
                      : "bg-surface-card border-outline-variant text-secondary hover:bg-surface-low"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={runGenerator}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:bg-primary-container transition-colors disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          <span>{loading ? "Generating Safe Workout..." : "Generate Safe Workout"}</span>
        </button>
      </div>

      {/* Generated Proposal Preview Card */}
      {result && (
        <div className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SafetyVerifiedBadge checks={result.validation.checks} />
            <span className="text-[11px] font-medium text-secondary">
              {result.generator === "gemini" ? "Gemini + Safety Validator" : "Deterministic Engine"}
            </span>
          </div>

          <div>
            <h2 className="font-display font-bold text-xl text-on-surface">
              {result.workout.title}
            </h2>
            <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
              {result.workout.rationale}
            </p>
          </div>

          <GuardrailBanner text={guardrailCue} />

          <div className="space-y-2">
            {result.workout.exercises.map((ex) => (
              <div
                key={ex.name}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-low border border-outline-variant/60"
              >
                <div>
                  <div className="font-semibold text-sm text-on-surface">{ex.name}</div>
                  <div className="text-xs text-on-surface-variant font-mono-tabular mt-0.5">
                    {ex.workingSets} × {ex.targetReps} reps
                    {ex.targetWeightLbs ? ` @ ${ex.targetWeightLbs} lbs` : ""} ·{" "}
                    <span className="font-sans text-primary font-semibold">
                      {formatStrengthEffort(ex.targetRpe, "plain_english")}
                    </span>{" "}
                    · {ex.restSeconds}s rest
                  </div>
                </div>
                <button
                  type="button"
                  onClick={runGenerator}
                  className="p-2 rounded-lg text-secondary hover:bg-surface-card"
                  title="Swap exercise"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>
            ))}

            {result.workout.cardioFinisher && (
              <div className="p-3.5 rounded-xl bg-tertiary-container/40 border border-tertiary/20">
                <div className="font-semibold text-sm text-on-surface">
                  {result.workout.cardioFinisher.title}
                </div>
                <div className="text-xs text-on-surface-variant font-mono-tabular mt-0.5">
                  {result.workout.cardioFinisher.durationMinutes} min ·{" "}
                  {result.workout.cardioFinisher.targetZone} · Cap{" "}
                  {result.workout.cardioFinisher.targetMaxHrBpm} bpm
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={startGeneratedWorkout}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>Start Workout</span>
            </button>
            <button
              type="button"
              onClick={runGenerator}
              className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-surface-low border border-outline-variant text-on-surface text-sm font-semibold hover:bg-surface-mid transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Regenerate</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
