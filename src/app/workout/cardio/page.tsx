"use client";

import React, { useEffect, useState } from "react";
import { Watch, RefreshCw, Heart, CheckCircle2, ShieldCheck } from "lucide-react";
import { EffortPicker } from "@/components/EffortPicker";

interface CardioSessionView {
  id: string;
  title: string;
  syncedAgo: string;
  durationFormatted: string;
  distanceMiles: number;
  avgPace: string;
  avgHrBpm: number;
  maxHrBpm: number;
  hrCapBpm: number;
  safetyPassed: boolean;
  zones: Array<{ label: string; minutes: number; pct: number; color: string }>;
  splits: Array<{ label: string; pace: string; avgHrBpm?: number }>;
  sessionRpe: number;
  notes: string;
}

export default function CardioSyncPage() {
  const [session, setSession] = useState<CardioSessionView | null>(null);
  const [hrCapBpm, setHrCapBpm] = useState(142);
  const [maxRpe, setMaxRpe] = useState(7.5);
  const [shortcutName, setShortcutName] = useState("Sync Fitness Center");
  const [loading, setLoading] = useState(true);

  const [effortRpe, setEffortRpe] = useState(6.5);
  const [notes, setNotes] = useState("");
  const [manualMode, setManualMode] = useState(false);
  const [manualTitle, setManualTitle] = useState("Zone 2 Walk / Run");
  const [manualDuration, setManualDuration] = useState(30);
  const [manualDistance, setManualDistance] = useState(2.0);
  const [saved, setSaved] = useState(false);

  async function loadLatest() {
    setLoading(true);
    try {
      const res = await fetch("/api/cardio");
      if (res.ok) {
        const data = await res.json();
        if (data.hrCapBpm) setHrCapBpm(data.hrCapBpm);
        if (data.maxRpe) setMaxRpe(data.maxRpe);
        if (data.appleShortcutName) setShortcutName(data.appleShortcutName);
        if (data.session) {
          setSession(data.session);
          setEffortRpe(data.session.sessionRpe ?? 6.5);
          setNotes(data.session.notes ?? "");
        } else {
          setSession(null);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadLatest();
  }, []);

  async function handleSaveFeedback() {
    if (!session) return;
    const res = await fetch("/api/cardio", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: session.id, sessionRpe: effortRpe, notes }),
    });
    if (res.ok) setSaved(true);
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/cardio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: manualTitle,
        durationMinutes: manualDuration,
        distanceMiles: manualDistance,
        sessionRpe: effortRpe,
        notes,
      }),
    });
    if (res.ok) {
      setManualMode(false);
      setSaved(true);
      await loadLatest();
    }
  }

  const shortcutHref = `shortcuts://run-shortcut?name=${encodeURIComponent(shortcutName)}`;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-card p-4 rounded-2xl border border-outline-variant">
        <div>
          <h1 className="font-display font-bold text-xl text-on-surface">
            {session ? session.title : "Cardio · Apple Watch Sync"}
          </h1>
          <div className="text-xs text-on-surface-variant flex items-center gap-1.5 mt-0.5">
            <Watch className="w-3.5 h-3.5 text-primary" />
            <span>{session ? session.syncedAgo : "No sessions synced yet"}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={shortcutHref}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync from Watch</span>
          </a>
          <button
            type="button"
            onClick={() => setManualMode((m) => !m)}
            className="px-3 py-2 rounded-xl bg-surface-low border border-outline-variant text-xs font-semibold text-secondary"
          >
            {manualMode ? "Back" : "Manual Log"}
          </button>
        </div>
      </div>

      {manualMode ? (
        <form
          onSubmit={(e) => void handleManualSubmit(e)}
          className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4"
        >
          <h2 className="font-display font-bold text-lg">Manual Cardio Log</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1 sm:col-span-3">
              <span className="font-semibold text-secondary">Session Title</span>
              <input
                type="text"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                className="w-full rounded-xl border border-outline-variant bg-surface-low px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-secondary">Duration (min)</span>
              <input
                type="number"
                min={1}
                value={manualDuration}
                onChange={(e) => setManualDuration(Number(e.target.value) || 1)}
                className="w-full rounded-xl border border-outline-variant bg-surface-low px-3 py-2 font-mono-tabular"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-secondary">Distance (mi)</span>
              <input
                type="number"
                step="0.1"
                min={0}
                value={manualDistance}
                onChange={(e) => setManualDistance(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-outline-variant bg-surface-low px-3 py-2 font-mono-tabular"
              />
            </label>
          </div>
          <EffortPicker
            mode="cardio"
            valueRpe={effortRpe}
            maxRpe={maxRpe}
            onChange={setEffortRpe}
          />
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
          >
            Save Manual Cardio Session
          </button>
        </form>
      ) : loading ? (
        <div className="p-6 rounded-2xl bg-surface-card border border-outline-variant text-xs text-secondary">
          Checking synced cardio sessions...
        </div>
      ) : !session ? (
        <div className="p-6 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
          <div className="font-display font-semibold text-base text-on-surface">
            No Apple Watch cardio sessions synced yet
          </div>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Record cardio on your Apple Watch with your HR cap ({hrCapBpm} bpm), then tap{" "}
            <strong>Sync from Watch</strong> above to pull duration, distance, pace, and heart rate zones automatically—or use <strong>Manual Log</strong>.
          </p>
        </div>
      ) : (
        <>
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-semibold ${
              session.safetyPassed
                ? "bg-success-container text-on-success-container"
                : "bg-warning-container text-on-warning-container"
            }`}
          >
            <ShieldCheck
              className={`w-4 h-4 shrink-0 ${
                session.safetyPassed ? "text-success" : "text-warning"
              }`}
            />
            <span>
              {session.maxHrBpm > 0
                ? `Cardio Guardrail ${session.safetyPassed ? "Passed" : "Flagged"} · Max ${session.maxHrBpm} bpm (Cap ${hrCapBpm} bpm)`
                : `Cardio Cap Active · Stay under ${hrCapBpm} bpm`}
            </span>
          </div>

          <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-surface-low">
                <div className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
                  Duration
                </div>
                <div className="font-mono-tabular text-xl font-bold mt-1">
                  {session.durationFormatted}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-surface-low">
                <div className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
                  Distance
                </div>
                <div className="font-mono-tabular text-xl font-bold mt-1">
                  {session.distanceMiles} mi
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-surface-low">
                <div className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
                  Avg Pace
                </div>
                <div className="font-mono-tabular text-xl font-bold mt-1">
                  {session.avgPace}
                </div>
              </div>
            </div>

            {session.avgHrBpm > 0 && (
              <div className="p-4 rounded-xl bg-surface-low space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-on-surface">
                      Heart Rate &amp; Zone Breakdown
                    </span>
                  </div>
                  <div className="font-mono-tabular text-xs text-on-surface-variant">
                    Avg <strong className="text-on-surface">{session.avgHrBpm}</strong> · Peak{" "}
                    <strong className="text-on-surface">{session.maxHrBpm} bpm</strong>
                  </div>
                </div>
                <div className="h-3 w-full rounded-full overflow-hidden flex bg-surface-mid">
                  {session.zones.map((z) => (
                    <div
                      key={z.label}
                      style={{ width: `${z.pct}%` }}
                      className={z.color}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
            <EffortPicker
              mode="cardio"
              valueRpe={effortRpe}
              maxRpe={maxRpe}
              onChange={setEffortRpe}
            />
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-secondary">
                Quick Note for Gemini
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-outline-variant bg-surface-low px-3.5 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleSaveFeedback()}
              className="w-full py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors inline-flex items-center justify-center gap-2"
            >
              {saved ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Session Saved</span>
                </>
              ) : (
                <span>Save Session</span>
              )}
            </button>
          </section>
        </>
      )}
    </div>
  );
}
