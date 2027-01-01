"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Minus,
  Plus,
  Wifi,
  WifiOff,
  Watch,
  CheckCircle2,
  Sparkles,
  Dumbbell,
  X,
} from "lucide-react";
import { DEFAULT_BP_SAFE_GUARDRAILS, type ProposedWorkout } from "@/lib/guardrails";
import { GuardrailBanner } from "@/components/SafetyBadge";
import { EffortPicker } from "@/components/EffortPicker";
import { RestTimerBar } from "@/components/RestTimerBar";
import { enqueueOfflineWorkout } from "@/lib/offline-queue";
import type { ActiveExerciseCard } from "@/lib/demo-data";

export default function ActiveWorkoutPage() {
  const [title, setTitle] = useState<string | null>(null);
  const [exercises, setExercises] = useState<ActiveExerciseCard[]>([]);
  const [cardioFinisher, setCardioFinisher] = useState<{
    title: string;
    target: string;
  } | null>(null);
  const [newExerciseName, setNewExerciseName] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restTrigger, setRestTrigger] = useState(0);
  const [activeRestDuration, setActiveRestDuration] = useState(
    DEFAULT_BP_SAFE_GUARDRAILS.minRestSeconds
  );
  const [guardrailCue, setGuardrailCue] = useState(
    DEFAULT_BP_SAFE_GUARDRAILS.mandatoryWorkoutCue
  );
  const [maxRpe, setMaxRpe] = useState(DEFAULT_BP_SAFE_GUARDRAILS.maxRpe);
  const [minRest, setMinRest] = useState(DEFAULT_BP_SAFE_GUARDRAILS.minRestSeconds);
  const [cardioDone, setCardioDone] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(navigator.onLine);

    // Load user's live guardrails from Postgres
    void (async () => {
      try {
        const res = await fetch("/api/profile");
        if (res.ok) {
          const data = await res.json();
          const g = data.profile?.guardrails;
          if (g) {
            setGuardrailCue(g.mandatoryWorkoutCue);
            setMaxRpe(g.maxRpe);
            setMinRest(g.minRestSeconds);
            setActiveRestDuration(g.minRestSeconds);
          }
        }
      } catch {
        // Keep defaults
      }
    })();

    // Load workout handed off from Quick Plan if present
    try {
      const raw = window.sessionStorage.getItem("fc_active_quick_plan");
      if (raw) {
        const proposed = JSON.parse(raw) as ProposedWorkout;
        setTitle(proposed.title);
        setExercises(
          proposed.exercises.map((ex, idx) => ({
            id: `qp-${idx}`,
            name: ex.name,
            muscleGroup: ex.muscleGroup,
            restSeconds: ex.restSeconds,
            sets: Array.from({ length: ex.workingSets }, (_, sIdx) => ({
              id: `qp-${idx}-s-${sIdx}`,
              setNumber: sIdx + 1,
              isWarmup: false,
              prevLabel: "New",
              weightLbs: ex.targetWeightLbs ?? 0,
              reps: ex.targetReps,
              rpe: ex.targetRpe,
              completed: false,
            })),
          }))
        );
        if (proposed.cardioFinisher) {
          setCardioFinisher({
            title: proposed.cardioFinisher.title,
            target: `${proposed.cardioFinisher.durationMinutes} min · ${proposed.cardioFinisher.targetZone} · Cap ${proposed.cardioFinisher.targetMaxHrBpm} bpm`,
          });
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!title) return;
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [title]);

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const secs = String(elapsedSec % 60).padStart(2, "0");

  function startBlankWorkout() {
    window.sessionStorage.removeItem("fc_active_quick_plan");
    setTitle("Custom Workout");
    setExercises([]);
    setCardioFinisher(null);
    setElapsedSec(0);
    setSavedBanner(null);
    setConfirmDiscard(false);
  }

  function discardWorkout() {
    window.sessionStorage.removeItem("fc_active_quick_plan");
    setTitle(null);
    setExercises([]);
    setCardioFinisher(null);
    setElapsedSec(0);
    setSavedBanner(null);
    setConfirmDiscard(false);
  }

  function addExercise(e: React.FormEvent) {
    e.preventDefault();
    const name = newExerciseName.trim();
    if (!name) return;
    const id = `ex-${Date.now()}`;
    setExercises((prev) => [
      ...prev,
      {
        id,
        name,
        muscleGroup: "Full Body",
        restSeconds: minRest,
        sets: [
          {
            id: `${id}-s1`,
            setNumber: 1,
            isWarmup: false,
            prevLabel: "New",
            weightLbs: 45,
            reps: 10,
            rpe: Math.min(7, maxRpe),
            completed: false,
          },
        ],
      },
    ]);
    setNewExerciseName("");
  }

  function addSet(exId: string) {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `${exId}-s-${Date.now()}`,
              setNumber: ex.sets.length + 1,
              isWarmup: false,
              prevLabel: last ? `${last.weightLbs} × ${last.reps}` : "New",
              weightLbs: last?.weightLbs ?? 45,
              reps: last?.reps ?? 10,
              rpe: last?.rpe ?? Math.min(7, maxRpe),
              completed: false,
            },
          ],
        };
      })
    );
  }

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

  function toggleSetComplete(
    exId: string,
    setId: string,
    restSeconds: number,
    current: boolean
  ) {
    updateSet(exId, setId, { completed: !current });
    if (!current) {
      setActiveRestDuration(Math.max(restSeconds, minRest));
      setRestTrigger((k) => k + 1);
    }
  }

  async function finishWorkout() {
    if (!title) return;
    const payload = {
      clientOfflineId: `offline-${Date.now()}`,
      queuedAt: new Date().toISOString(),
      title,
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
          restSeconds: ex.restSeconds,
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
      window.sessionStorage.removeItem("fc_active_quick_plan");
      setSavedBanner("Workout saved to PostgreSQL.");
    } catch {
      enqueueOfflineWorkout(payload);
      setSavedBanner("Offline — saved locally and queued to sync automatically.");
    }
  }

  if (!title) {
    return (
      <div className="max-w-xl mx-auto space-y-5 pt-4">
        <GuardrailBanner text={guardrailCue} />
        <div className="p-6 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
          <h1 className="font-display font-bold text-2xl text-on-surface">
            No Active Workout
          </h1>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Generate a time-budgeted, safety-verified session with Quick Plan or start a blank workout to log sets manually.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link
              href="/quick-plan"
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              <Sparkles className="w-4 h-4" />
              <span>Plan Today&apos;s Workout</span>
            </Link>
            <button
              type="button"
              onClick={startBlankWorkout}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-surface-low border border-outline-variant text-on-surface text-sm font-semibold hover:bg-surface-mid"
            >
              <Dumbbell className="w-4 h-4" />
              <span>Start Blank Workout</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-24">
      <div className="flex items-center justify-between gap-3 bg-surface-card p-4 rounded-2xl border border-outline-variant">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display font-bold text-lg md:text-xl text-on-surface">
              {title}
            </h1>
            <span className="font-mono-tabular text-xs font-semibold px-2 py-0.5 rounded-full bg-surface-low text-secondary">
              {mins}:{secs}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-on-surface-variant mt-0.5">
            <span className="inline-flex items-center gap-1 text-success font-medium">
              {online ? (
                <Wifi className="w-3 h-3" />
              ) : (
                <WifiOff className="w-3 h-3 text-warning" />
              )}
              {online ? "Offline Ready · Synced" : "Offline Mode"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmDiscard(true)}
            className="px-3 py-2 rounded-xl bg-surface-low border border-outline-variant text-secondary text-xs font-semibold hover:bg-error-container/50 hover:text-error transition-colors inline-flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>Discard</span>
          </button>
          <button
            type="button"
            onClick={() => void finishWorkout()}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors"
          >
            Finish
          </button>
        </div>
      </div>

      {confirmDiscard && (
        <div className="p-3.5 rounded-xl bg-error-container/60 border border-error/25 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-on-error-container">
            Discard this workout? Unsaved sets will not be logged.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDiscard(false)}
              className="px-3 py-1.5 rounded-lg bg-surface-card border border-outline-variant text-on-surface font-semibold"
            >
              Keep Going
            </button>
            <button
              type="button"
              onClick={discardWorkout}
              className="px-3 py-1.5 rounded-lg bg-error text-on-error font-semibold"
            >
              Discard Workout
            </button>
          </div>
        </div>
      )}

      <GuardrailBanner text={guardrailCue} />

      {savedBanner && (
        <div className="p-3.5 rounded-xl bg-success-container text-on-success-container text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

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
            <button
              type="button"
              onClick={() => addSet(ex.id)}
              className="px-2.5 py-1 rounded-lg bg-surface-low border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-mid"
            >
              + Set
            </button>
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
                    <span className="w-7 h-7 rounded-lg flex items-center justify-center font-mono-tabular text-xs font-bold bg-surface-card border border-outline-variant text-on-surface">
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

                {!set.isWarmup && (
                  <EffortPicker
                    mode="strength"
                    valueRpe={set.rpe}
                    maxRpe={maxRpe}
                    onChange={(rpe) => updateSet(ex.id, set.id, { rpe })}
                  />
                )}
              </div>
            ))}
          </div>
        </section>
      ))}

      {/* Add Exercise Form */}
      <form
        onSubmit={addExercise}
        className="flex gap-2 p-3 rounded-2xl bg-surface-card border border-outline-variant"
      >
        <input
          type="text"
          placeholder="Add exercise (e.g. Goblet Squat)"
          value={newExerciseName}
          onChange={(e) => setNewExerciseName(e.target.value)}
          className="flex-1 rounded-xl border border-outline-variant bg-surface-low px-3.5 py-2 text-xs text-on-surface"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-primary-tint text-primary text-xs font-semibold hover:bg-primary/15"
        >
          + Exercise
        </button>
      </form>

      {cardioFinisher && (
        <section className="p-4 rounded-2xl bg-surface-card border border-outline-variant flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-on-surface">
              {cardioFinisher.title}
            </div>
            <div className="text-xs text-on-surface-variant font-mono-tabular mt-0.5">
              {cardioFinisher.target}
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
      )}

      <RestTimerBar defaultSeconds={activeRestDuration} triggerKey={restTrigger} />
    </div>
  );
}
