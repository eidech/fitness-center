"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Heart, ShieldCheck, Dumbbell, Watch, FileText, CheckCircle2, Trash2 } from "lucide-react";
import { formatStrengthEffort } from "@/lib/effort";
import { EffortPicker } from "@/components/EffortPicker";

interface CardioDetail {
  id: string;
  title: string;
  source: string;
  recordedAt: string;
  durationFormatted: string;
  distanceMiles: number;
  avgPace: string;
  avgHrBpm: number;
  maxHrBpm: number;
  hrCapBpm: number;
  safetyPassed: boolean;
  sessionRpe: number | null;
  notes: string;
  zones: Array<{ label: string; minutes: number; pct: number; color: string }>;
}

interface StrengthSet {
  id: string;
  exerciseName: string;
  muscleGroup: string;
  setOrder: number;
  isWarmup: boolean;
  actualWeightLbs: number | null;
  actualReps: number | null;
  actualRpe: number | null;
  restSeconds: number;
  completed: boolean;
}

interface StrengthDetail {
  id: string;
  title: string;
  status: string;
  durationMinutes: number;
  completedAt: string;
  safetyVerified: boolean;
  notes: string;
  sets: StrengthSet[];
}

export default function SessionDetailPage() {
  const params = useParams<{ type: string; id: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [effortDisplay, setEffortDisplay] = useState<"plain_english" | "rpe">("plain_english");
  const [cardio, setCardio] = useState<CardioDetail | null>(null);
  const [strength, setStrength] = useState<StrengthDetail | null>(null);
  const [editRpe, setEditRpe] = useState<number>(6.5);
  const [editNotes, setEditNotes] = useState<string>("");
  const [savingCardio, setSavingCardio] = useState(false);
  const [savedCardio, setSavedCardio] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!params?.type || !params?.id) return;
    void (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/sessions/${params.type}/${params.id}`);
        if (!res.ok) {
          setError("Session not found.");
          return;
        }
        const data = await res.json();
        if (data.effortDisplay) setEffortDisplay(data.effortDisplay);
        if (data.type === "cardio") {
          setCardio(data.session);
          setEditRpe(data.session.sessionRpe ?? 6.5);
          setEditNotes(data.session.notes ?? "");
        }
        if (data.type === "strength") setStrength(data.session);
      } catch {
        setError("Failed to load session log.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params?.type, params?.id]);

  async function saveCardioFeedback() {
    if (!cardio) return;
    setSavingCardio(true);
    setSavedCardio(false);
    try {
      const res = await fetch("/api/cardio", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: cardio.id,
          sessionRpe: editRpe,
          notes: editNotes,
        }),
      });
      if (res.ok) {
        setCardio((prev) =>
          prev ? { ...prev, sessionRpe: editRpe, notes: editNotes } : prev
        );
        setSavedCardio(true);
        setTimeout(() => setSavedCardio(false), 2500);
      }
    } finally {
      setSavingCardio(false);
    }
  }

  async function deleteSession() {
    if (!params?.type || !params?.id) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/sessions/${params.type}/${params.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/progress");
        router.refresh();
      } else {
        setError("Failed to delete session.");
        setConfirmDelete(false);
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <Link
        href="/progress"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-on-surface"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Progress &amp; History</span>
      </Link>

      {loading ? (
        <div className="p-6 rounded-2xl bg-surface-card border border-outline-variant text-xs text-secondary">
          Loading session log...
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl bg-error-container text-on-error-container text-xs font-semibold">
          {error}
        </div>
      ) : cardio ? (
        <>
          <div className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-1">
            <div className="flex items-center gap-2 text-xs text-secondary">
              <Watch className="w-3.5 h-3.5 text-primary" />
              <span>
                {new Date(cardio.recordedAt).toLocaleString([], {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}{" "}
                · {cardio.source === "apple_health" ? "Apple Watch" : "Manual"}
              </span>
            </div>
            <h1 className="font-display font-bold text-2xl text-on-surface">
              {cardio.title}
            </h1>
          </div>

          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-semibold ${
              cardio.safetyPassed
                ? "bg-success-container text-on-success-container"
                : "bg-warning-container text-on-warning-container"
            }`}
          >
            <ShieldCheck
              className={`w-4 h-4 shrink-0 ${
                cardio.safetyPassed ? "text-success" : "text-warning"
              }`}
            />
            <span>
              {cardio.maxHrBpm > 0
                ? `Cardio Guardrail ${cardio.safetyPassed ? "Passed" : "Flagged"} · Max ${cardio.maxHrBpm} bpm (Cap ${cardio.hrCapBpm} bpm)`
                : `Logged under ${cardio.hrCapBpm} bpm cap`}
            </span>
          </div>

          <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-surface-low">
                <div className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
                  Duration
                </div>
                <div className="font-mono-tabular text-xl font-bold mt-1">
                  {cardio.durationFormatted}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-surface-low">
                <div className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
                  Distance
                </div>
                <div className="font-mono-tabular text-xl font-bold mt-1">
                  {cardio.distanceMiles} mi
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-surface-low">
                <div className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
                  Avg Pace
                </div>
                <div className="font-mono-tabular text-xl font-bold mt-1">
                  {cardio.avgPace}
                </div>
              </div>
            </div>

            {cardio.avgHrBpm > 0 && (
              <div className="p-4 rounded-xl bg-surface-low space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-on-surface">
                      Heart Rate &amp; Zones
                    </span>
                  </div>
                  <div className="font-mono-tabular text-xs text-on-surface-variant">
                    Avg <strong className="text-on-surface">{cardio.avgHrBpm}</strong> · Peak{" "}
                    <strong className="text-on-surface">{cardio.maxHrBpm} bpm</strong>
                  </div>
                </div>
                <div className="h-3 w-full rounded-full overflow-hidden flex bg-surface-mid">
                  {cardio.zones.map((z) => (
                    <div
                      key={z.label}
                      style={{ width: `${z.pct}%` }}
                      className={z.color}
                      title={`${z.label}: ${z.minutes}m (${z.pct}%)`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-3 text-xs font-mono-tabular text-secondary">
                  {cardio.zones.map((z) => (
                    <span key={z.label}>
                      {z.label}: {z.minutes}m ({z.pct}%)
                    </span>
                  ))}
                </div>
              </div>
            )}

          </section>

          <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
            <EffortPicker
              mode="cardio"
              valueRpe={editRpe}
              maxRpe={7.5}
              onChange={setEditRpe}
            />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-secondary">
                <FileText className="w-3.5 h-3.5" />
                <span>Notes for Gemini</span>
              </div>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="How did this run feel? Any breathing or pacing notes..."
                className="w-full rounded-xl border border-outline-variant bg-surface-low px-3.5 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <button
              type="button"
              disabled={savingCardio}
              onClick={() => void saveCardioFeedback()}
              className="w-full py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {savedCardio ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Saved to Postgres</span>
                </>
              ) : (
                <span>{savingCardio ? "Saving..." : "Save Effort & Notes"}</span>
              )}
            </button>
          </section>
        </>
      ) : strength ? (
        <>
          <div className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-1">
            <div className="flex items-center gap-2 text-xs text-secondary">
              <Dumbbell className="w-3.5 h-3.5 text-primary" />
              <span>
                {new Date(strength.completedAt).toLocaleString([], {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}{" "}
                · {strength.durationMinutes} min
              </span>
            </div>
            <h1 className="font-display font-bold text-2xl text-on-surface">
              {strength.title}
            </h1>
          </div>

          {/* Group sets by exerciseName */}
          {Array.from(
            strength.sets.reduce((map, s) => {
              const list = map.get(s.exerciseName) ?? [];
              list.push(s);
              map.set(s.exerciseName, list);
              return map;
            }, new Map<string, StrengthSet[]>())
          ).map(([exerciseName, sets]) => (
            <section
              key={exerciseName}
              className="p-4 rounded-2xl bg-surface-card border border-outline-variant space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-on-surface">
                  {exerciseName}
                </h2>
                <span className="text-xs text-secondary">{sets[0]?.muscleGroup}</span>
              </div>
              <div className="divide-y divide-outline-variant rounded-xl border border-outline-variant bg-surface-low/50">
                {sets.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between px-3.5 py-2.5 text-xs font-mono-tabular"
                  >
                    <span className="font-semibold text-secondary">
                      {s.isWarmup ? "Warm-up" : `Set ${s.setOrder}`}
                    </span>
                    <span className="font-bold text-on-surface">
                      {s.actualWeightLbs ?? 0} lbs × {s.actualReps ?? 0} reps
                    </span>
                    <span className="font-sans px-2 py-0.5 rounded-full bg-surface-card border border-outline-variant text-on-surface">
                      {formatStrengthEffort(s.actualRpe, effortDisplay)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}

          {strength.notes && (
            <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-secondary">
                <FileText className="w-3.5 h-3.5" />
                <span>Saved Notes</span>
              </div>
              <p className="text-sm text-on-surface whitespace-pre-wrap">{strength.notes}</p>
            </section>
          )}
        </>
      ) : null}

      {!loading && !error && (cardio || strength) && (
        <div className="pt-2 border-t border-outline-variant flex items-center justify-between gap-3">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-error hover:bg-error-container/50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Session</span>
            </button>
          ) : (
            <div className="w-full p-3.5 rounded-xl bg-error-container/60 border border-error/25 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-on-error-container">
                Permanently delete this session from your log?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 rounded-lg bg-surface-card border border-outline-variant text-on-surface font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void deleteSession()}
                  className="px-3 py-1.5 rounded-lg bg-error text-on-error font-semibold disabled:opacity-60"
                >
                  {deleting ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
