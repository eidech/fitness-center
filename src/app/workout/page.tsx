"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Minus, Plus, Wifi, WifiOff, Watch, CheckCircle2 } from "lucide-react";
import { DEMO_ACTIVE_WORKOUT, type ActiveExerciseCard } from "@/lib/demo-data";
import { DEFAULT_BP_SAFE_GUARDRAILS } from "@/lib/guardrails";
import { GuardrailBanner } from "@/components/SafetyBadge";
import { EffortPicker } from "@/components/EffortPicker";
import { RestTimerBar } from "@/components/RestTimerBar";
import { enqueueOfflineWorkout } from "@/lib/offline-queue";

export default function ActiveWorkoutPage() {
  const [exercises, setExercises] = useState<ActiveExerciseCard[]>(
    DEMO_ACTIVE_WORKOUT.exercises
  );
  const [elapsedSec, setElapsedSec] = useState(1425);
  const [restTrigger, setRestTrigger] = useState(0);
  const [activeRestDuration, setActiveRestDuration] = useState(90);
  const [cardioDone, setCardioDone] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(navigator.onLine);
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const secs = String(elapsedSec % 60).padStart(2, "0");

  function updateSet(
    exId: string,
    setId: string,
    patch: Partial<ActiveExerciseCard["sets"][number]>
  ) {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
        };
      })
    );
  }

  function toggleSetComplete(exId: string, setId: string, restSeconds: number, current: boolean) {
    updateSet(exId, setId, { completed: !current });
    if (!current) {
      setActiveRestDuration(Math.max(restSeconds, DEFAULT_BP_SAFE_GUARDRAILS.minRestSeconds));
      setRestTrigger((k) => k + 1);
    }
  }

  async function finishWorkout() {
    const payload = {
      clientOfflineId: `offline-${Date.now()}`,
      queuedAt: new Date().toISOString(),
      title: DEMO_ACTIVE_WORKOUT.title,
      type: "strength" as const,
      durationMinutes: Math.max(1, Math.round(elapsedSec / 60)),
      sets: exercises.flatMap((ex) =>
        ex.sets.map((s) => ({
          exerciseName: ex.name,
          muscleGroup: ex.muscleGroup,
          setOrder: s.setNumber,
          isWarmup: s.isWarmup,
          actualWeightLbs: s.weightLbs,
          actualReps: s.reps,
          actualRpe: s.rpe,
          completed: s.completed,
        }))
      ),
    };

    try {
      const res = await fetch("/api/workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Sync error");
      setSavedBanner("Workout saved & synced to Fitness Center.");
    } catch {
      enqueueOfflineWorkout(payload);
      setSavedBanner("Offline — saved locally and queued to sync automatically.");
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-24">
      {/* Compact Sticky Workout Header */}
      <div className="flex items-center justify-between gap-3 bg-surface-card p-4 rounded-2xl border border-outline-variant">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display font-bold text-lg md:text-xl text-on-surface">
              {DEMO_ACTIVE_WORKOUT.title}
            </h1>
            <span className="font-mono-tabular text-xs font-semibold px-2 py-0.5 rounded-full bg-surface-low text-secondary">
              {mins}:{secs}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-on-surface-variant mt-0.5">
            <span>{DEMO_ACTIVE_WORKOUT.mesocycleLabel}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-success font-medium">
              {online ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3 text-warning" />}
              {online ? "Offline Ready · Synced" : "Offline Mode"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={finishWorkout}
          className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors"
        >
          Finish
        </button>
      </div>

      {/* Persistent BP-Safe Guardrail Banner */}
      <GuardrailBanner text={DEFAULT_BP_SAFE_GUARDRAILS.mandatoryWorkoutCue} />

      {savedBanner && (
        <div className="p-3.5 rounded-xl bg-success-container text-on-success-container text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* Strength Exercise Cards */}
      {exercises.map((ex) => (
        <section
          key={ex.id}
          className="p-4 rounded-2xl bg-surface-card border border-outline-variant space-y-3"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-base text-on-surface">{ex.name}</h2>
              <span className="text-xs text-secondary">
                {ex.muscleGroup} · Min {ex.restSeconds}s rest
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {ex.sets.map((set) => (
              <div
                key={set.id}
                className={`p-3 rounded-xl border space-y-3 transition-colors ${
                  set.completed
                    ? "bg-primary-tint/45 border-primary/25"
                    : "bg-surface-low/60 border-outline-variant/80"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono-tabular text-xs font-bold ${
                        set.isWarmup
                          ? "bg-secondary-container text-on-secondary-container"
                          : "bg-surface-card border border-outline-variant text-on-surface"
                      }`}
                    >
                      {set.isWarmup ? "W" : set.setNumber}
                    </span>
                    <span className="text-xs text-secondary font-mono-tabular">
                      Prev: {set.prevLabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      toggleSetComplete(ex.id, set.id, ex.restSeconds, set.completed)
                    }
                    className={`min-w-[44px] h-10 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
                      set.completed
                        ? "bg-primary text-on-primary"
                        : "bg-surface-card border border-outline-variant text-on-surface hover:bg-primary-tint"
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>{set.completed ? "Done" : "Log"}</span>
                  </button>
                </div>

                {/* Large Thumb-Friendly Weight & Rep Steppers */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex items-center justify-between bg-surface-card rounded-xl border border-outline-variant p-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateSet(ex.id, set.id, {
                          weightLbs: Math.max(0, set.weightLbs - 5),
                        })
                      }
                      className="w-9 h-9 rounded-lg bg-surface-low flex items-center justify-center text-on-surface"
                      aria-label="Decrease weight"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="text-center">
                      <div className="font-mono-tabular text-sm font-bold">{set.weightLbs}</div>
                      <div className="text-[10px] text-secondary uppercase">lbs</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateSet(ex.id, set.id, { weightLbs: set.weightLbs + 5 })
                      }
                      className="w-9 h-9 rounded-lg bg-surface-low flex items-center justify-center text-on-surface"
                      aria-label="Increase weight"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between bg-surface-card rounded-xl border border-outline-variant p-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateSet(ex.id, set.id, { reps: Math.max(1, set.reps - 1) })
                      }
                      className="w-9 h-9 rounded-lg bg-surface-low flex items-center justify-center text-on-surface"
                      aria-label="Decrease reps"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="text-center">
                      <div className="font-mono-tabular text-sm font-bold">{set.reps}</div>
                      <div className="text-[10px] text-secondary uppercase">reps</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateSet(ex.id, set.id, { reps: set.reps + 1 })}
                      className="w-9 h-9 rounded-lg bg-surface-low flex items-center justify-center text-on-surface"
                      aria-label="Increase reps"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Plain-English Effort Picker */}
                {!set.isWarmup && (
                  <EffortPicker
                    mode="strength"
                    valueRpe={set.rpe}
                    maxRpe={DEFAULT_BP_SAFE_GUARDRAILS.maxRpe}
                    onChange={(rpe) => updateSet(ex.id, set.id, { rpe })}
                  />
                )}
              </div>
            ))}
          </div>
        </section>
      ))}

      {/* Cardio Finisher Block */}
      <section className="p-4 rounded-2xl bg-surface-card border border-outline-variant flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-on-surface">
            {DEMO_ACTIVE_WORKOUT.cardioFinisher.title}
          </div>
          <div className="text-xs text-on-surface-variant font-mono-tabular mt-0.5">
            {DEMO_ACTIVE_WORKOUT.cardioFinisher.target}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/workout/cardio"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-tertiary-container text-on-tertiary-container text-xs font-semibold"
          >
            <Watch className="w-3.5 h-3.5" />
            <span>Watch Sync</span>
          </Link>
          <button
            type="button"
            onClick={() => setCardioDone((d) => !d)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold ${
              cardioDone
                ? "bg-primary text-on-primary"
                : "bg-surface-low border border-outline-variant text-on-surface"
            }`}
          >
            {cardioDone ? "Done" : "Check"}
          </button>
        </div>
      </section>

      <RestTimerBar defaultSeconds={activeRestDuration} triggerKey={restTrigger} />
    </div>
  );
}
