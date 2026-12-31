"use client";

import React, { useEffect, useState } from "react";
import { Watch, RefreshCw, Heart, CheckCircle2, ShieldCheck } from "lucide-react";
import { DEMO_CARDIO_SESSION, DEMO_PROFILE } from "@/lib/demo-data";
import { EffortPicker } from "@/components/EffortPicker";

export default function CardioSyncPage() {
  const [session, setSession] = useState(DEMO_CARDIO_SESSION);
  const [effortRpe, setEffortRpe] = useState(DEMO_CARDIO_SESSION.sessionRpe);
  const [notes, setNotes] = useState(DEMO_CARDIO_SESSION.notes);
  const [manualMode, setManualMode] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/cardio");
        if (res.ok) {
          const data = await res.json();
          if (data.session) {
            setSession(data.session);
            setEffortRpe(data.session.sessionRpe ?? 6.5);
            setNotes(data.session.notes ?? "");
          }
        }
      } catch {
        // Keep starter data
      }
    })();
  }, []);

  async function handleSave() {
    await fetch("/api/cardio", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: session.id, sessionRpe: effortRpe, notes }),
    });
    setSaved(true);
  }

  const shortcutHref = `shortcuts://run-shortcut?name=${encodeURIComponent(
    DEMO_PROFILE.appleShortcutName
  )}`;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Top Bar with 1-Tap Apple Watch Shortcut Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-card p-4 rounded-2xl border border-outline-variant">
        <div>
          <h1 className="font-display font-bold text-xl text-on-surface">
            {DEMO_CARDIO_SESSION.title}
          </h1>
          <div className="text-xs text-on-surface-variant flex items-center gap-1.5 mt-0.5">
            <Watch className="w-3.5 h-3.5 text-primary" />
            <span>{DEMO_CARDIO_SESSION.syncedAgo}</span>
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
            {manualMode ? "Watch View" : "Manual Log"}
          </button>
        </div>
      </div>

      {/* Cardio Guardrail Status Banner */}
      <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-success-container text-on-success-container text-xs font-semibold">
        <ShieldCheck className="w-4 h-4 text-success shrink-0" />
        <span>
          Cardio Guardrail Passed · Max {DEMO_CARDIO_SESSION.maxHrBpm} bpm (Cap{" "}
          {DEMO_CARDIO_SESSION.hrCapBpm} bpm)
        </span>
      </div>

      {/* Read-Only Apple Watch Telemetry */}
      <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Imported from Apple Health
          </span>
          <span className="text-[11px] font-medium text-tertiary">No manual HR entry needed</span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
              Duration
            </div>
            <div className="font-mono-tabular text-xl font-bold mt-1">
              {DEMO_CARDIO_SESSION.durationFormatted}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
              Distance
            </div>
            <div className="font-mono-tabular text-xl font-bold mt-1">
              {DEMO_CARDIO_SESSION.distanceMiles} mi
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-low">
            <div className="text-[11px] uppercase tracking-wider text-secondary font-semibold">
              Avg Pace
            </div>
            <div className="font-mono-tabular text-xl font-bold mt-1">
              {DEMO_CARDIO_SESSION.avgPace}
            </div>
          </div>
        </div>

        {/* Heart Rate & Zone Breakdown */}
        <div className="p-4 rounded-xl bg-surface-low space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-on-surface">
                Heart Rate &amp; Zone Breakdown
              </span>
            </div>
            <div className="font-mono-tabular text-xs text-on-surface-variant">
              Avg <strong className="text-on-surface">{DEMO_CARDIO_SESSION.avgHrBpm}</strong> · Peak{" "}
              <strong className="text-on-surface">{DEMO_CARDIO_SESSION.maxHrBpm} bpm</strong>
            </div>
          </div>

          <div className="h-3 w-full rounded-full overflow-hidden flex bg-surface-mid">
            {DEMO_CARDIO_SESSION.zones.map((z) => (
              <div
                key={z.label}
                style={{ width: `${z.pct}%` }}
                className={z.color}
                title={`${z.label}: ${z.minutes} min (${z.pct}%)`}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-secondary">
            <div className="flex items-center gap-3">
              {DEMO_CARDIO_SESSION.zones.map((z) => (
                <span key={z.label} className="font-mono-tabular">
                  {z.label}: {z.minutes}m ({z.pct}%)
                </span>
              ))}
            </div>
            <span className="font-mono-tabular font-semibold text-success">
              Cap {DEMO_CARDIO_SESSION.hrCapBpm} bpm
            </span>
          </div>
        </div>

        {/* Auto-Imported Splits */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Splits (Apple Watch)
          </div>
          <div className="divide-y divide-outline-variant rounded-xl border border-outline-variant bg-surface-card">
            {DEMO_CARDIO_SESSION.splits.map((s) => (
              <div
                key={s.label}
                className="flex items-center justify-between px-3.5 py-2.5 text-xs font-mono-tabular"
              >
                <span className="font-sans font-semibold text-on-surface">{s.label}</span>
                <span>{s.pace}</span>
                <span className="text-secondary">{s.avgHrBpm} bpm</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Talk-Test Effort & Coach Note */}
      <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
        <EffortPicker
          mode="cardio"
          valueRpe={effortRpe}
          maxRpe={DEMO_PROFILE.guardrails.maxRpe}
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
          onClick={() => void handleSave()}
          className="w-full py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors inline-flex items-center justify-center gap-2"
        >
          {saved ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Session Saved &amp; Available to Gemini MCP</span>
            </>
          ) : (
            <span>Save Session</span>
          )}
        </button>
      </section>
    </div>
  );
}
