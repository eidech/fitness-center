"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Heart,
  Flame,
  TrendingUp,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { DEMO_PROGRESS } from "@/lib/demo-data";

const EXERCISES = [
  "Barbell Bench Press",
  "Chest-Supported Dumbbell Row",
  "Goblet Squat",
  "Incline Dumbbell Press",
];

const HEATMAP_CELLS = [
  0, 1, 2, 0, 1, 3, 0, 1, 2, 0, 1, 0, 2, 0,
  1, 0, 2, 1, 0, 1, 0, 1, 2, 0, 3, 0, 1, 0,
  1, 2, 0, 1, 2, 0, 1, 0, 1, 2, 0, 1, 3, 0,
  1, 0, 1, 2, 0, 1, 0, 2, 1, 0, 1, 2, 0, 1,
];

export default function ProgressPage() {
  const [progress, setProgress] = useState(DEMO_PROGRESS);
  const [selectedExercise, setSelectedExercise] = useState(EXERCISES[0]);
  const [range, setRange] = useState<"4W" | "8W" | "12W" | "Block">("8W");
  const [filter, setFilter] = useState<"all" | "strength" | "cardio">("all");

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/progress");
        if (res.ok) {
          const data = await res.json();
          if (data.progress) setProgress(data.progress);
        }
      } catch {
        // Keep starter data
      }
    })();
  }, []);

  const filteredSessions = progress.recentSessions.filter((s) =>
    filter === "all" ? true : s.type === filter
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-primary-tint text-primary text-xs font-semibold">
            Goal: Hypertrophy + Zone 2 Base · Week 3 of 6
          </span>
          <h1 className="font-display font-bold text-2xl md:text-3xl tracking-tight mt-1.5">
            Progress &amp; Readiness
          </h1>
        </div>

        <div className="inline-flex rounded-xl bg-surface-card border border-outline-variant p-1 self-start">
          {(["4W", "8W", "12W", "Block"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                range === r
                  ? "bg-primary text-on-primary"
                  : "text-secondary hover:text-on-surface"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Top 4-Card KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-surface-card border border-outline-variant">
          <div className="flex items-center justify-between text-xs font-semibold text-secondary">
            <span>Weekly Consistency</span>
            <Flame className="w-4 h-4 text-primary" />
          </div>
          <div className="font-display font-bold text-xl mt-2">
            {DEMO_PROGRESS.kpis.weeklySessions}
          </div>
          <div className="text-xs text-success font-medium mt-0.5">
            {DEMO_PROGRESS.kpis.streakWeeks}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-card border border-outline-variant">
          <div className="flex items-center justify-between text-xs font-semibold text-secondary">
            <span>Guardrail Compliance</span>
            <ShieldCheck className="w-4 h-4 text-success" />
          </div>
          <div className="font-display font-bold text-xl mt-2">
            {DEMO_PROGRESS.kpis.bpSafePct}
          </div>
          <div className="text-xs text-success font-medium mt-0.5">
            {DEMO_PROGRESS.kpis.hrCapBreaches}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-card border border-outline-variant">
          <div className="flex items-center justify-between text-xs font-semibold text-secondary">
            <span>Apple Watch Heart Health</span>
            <Heart className="w-4 h-4 text-tertiary" />
          </div>
          <div className="font-display font-bold text-xl mt-2 font-mono-tabular">
            {DEMO_PROGRESS.kpis.restingHr}
          </div>
          <div className="text-xs text-on-surface-variant font-mono-tabular mt-0.5">
            HRV {DEMO_PROGRESS.kpis.hrvMs} · {DEMO_PROGRESS.kpis.zone2Pct}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-card border border-outline-variant">
          <div className="flex items-center justify-between text-xs font-semibold text-secondary">
            <span>Monthly Volume</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div className="font-display font-bold text-xl mt-2">
            {DEMO_PROGRESS.kpis.monthlyVolumeDelta}
          </div>
          <div className="text-xs text-on-surface-variant mt-0.5">
            Steady progression within cap
          </div>
        </div>
      </div>

      {/* Main 2-Column Analytical Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (~60%): Strength Explorer, Muscle Volume, Cardio Efficiency */}
        <div className="lg:col-span-7 space-y-5">
          {/* Safe Strength Progression Explorer */}
          <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-lg">
                  Safe Strength Progression
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Weight rising while keeping 2–3 reps in the tank
                </p>
              </div>
              <select
                value={selectedExercise}
                onChange={(e) => setSelectedExercise(e.target.value)}
                className="rounded-xl border border-outline-variant bg-surface-low px-3 py-2 text-xs font-semibold text-on-surface"
              >
                {EXERCISES.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-8 gap-2 items-end h-40 pt-4">
              {DEMO_PROGRESS.strengthTrend.map((pt) => {
                const heightPct = Math.round(((pt.weight - 140) / 30) * 100);
                return (
                  <div key={pt.week} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="font-mono-tabular text-[10px] font-semibold text-on-surface">
                      {pt.weight}
                    </span>
                    <div
                      style={{ height: `${Math.max(20, heightPct)}%` }}
                      className="w-full rounded-t-lg bg-primary/85 hover:bg-primary transition-colors"
                      title={`${pt.week}: ${pt.weight} lbs (${pt.effort})`}
                    />
                    <span className="text-[10px] text-secondary font-mono-tabular">{pt.week}</span>
                  </div>
                );
              })}
            </div>
            <div className="text-xs text-success font-medium bg-success-container/60 px-3 py-2 rounded-xl">
              {selectedExercise}: +15 lbs over 8 weeks while effort stayed steady at 2–3 reps left.
            </div>
          </section>

          {/* Weekly Muscle Group Volume & Readiness */}
          <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
            <h2 className="font-display font-bold text-lg">
              Weekly Volume &amp; Muscle Readiness
            </h2>
            <div className="space-y-3">
              {DEMO_PROGRESS.muscleVolume.map((m) => {
                const pct = Math.min(100, Math.round((m.sets / m.target) * 100));
                return (
                  <div key={m.group} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-on-surface">{m.group}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-secondary">
                          {m.sets} / {m.target} sets
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container text-[10px] font-semibold">
                          {m.status}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-surface-mid overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-primary"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Apple Watch Cardio & Aerobic Efficiency */}
          <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
            <div>
              <h2 className="font-display font-bold text-lg">
                Cardio &amp; Aerobic Efficiency (Apple Watch)
              </h2>
              <p className="text-xs text-on-surface-variant">
                Weekly Zone 2 minutes and pace improvement under the 142 bpm cap
              </p>
            </div>
            <div className="grid grid-cols-6 gap-2 items-end h-32 pt-2">
              {DEMO_PROGRESS.cardioTrend.map((c) => (
                <div key={c.week} className="flex flex-col items-center gap-1 h-full justify-end">
                  <span className="font-mono-tabular text-[10px] text-tertiary font-semibold">
                    {c.zone2Min}m
                  </span>
                  <div
                    style={{ height: `${Math.round((c.zone2Min / 100) * 100)}%` }}
                    className="w-full rounded-t-lg bg-tertiary/80"
                    title={`${c.week}: ${c.zone2Min}m Zone 2 · Avg ${c.avgHr} bpm · ${c.pace}/mi`}
                  />
                  <span className="text-[10px] text-secondary font-mono-tabular">{c.week}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column (~40%): Heatmap, Gemini Insights, Recent Sessions */}
        <div className="lg:col-span-5 space-y-5">
          {/* Consistency Heatmap */}
          <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Consistency Heatmap</h2>
              <div className="flex items-center gap-2 text-[10px] text-secondary">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-primary" /> Strength
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-tertiary" /> Cardio
                </span>
              </div>
            </div>
            <div className="grid grid-cols-14 gap-1.5">
              {HEATMAP_CELLS.map((val, idx) => (
                <div
                  key={idx}
                  className={`aspect-square rounded-[4px] ${
                    val === 0
                      ? "bg-surface-mid"
                      : val === 1
                      ? "bg-primary"
                      : val === 2
                      ? "bg-tertiary"
                      : "bg-success"
                  }`}
                />
              ))}
            </div>
          </section>

          {/* Gemini Coach Insights */}
          <section className="p-5 rounded-2xl bg-surface-card border border-tertiary/25 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container text-[11px] font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-tertiary" />
              <span>Gemini Coach Insights</span>
            </div>
            <ul className="space-y-2 text-xs text-on-surface-variant leading-relaxed list-disc pl-4">
              <li>
                Upper body working volume rose 12% while keeping 2–3 reps in the tank—ready for +5 lbs on Bench Press this week.
              </li>
              <li>
                Zone 2 running pace improved by 31 sec/mi at a lower average heart rate (132 bpm), confirming strong aerobic adaptation.
              </li>
            </ul>
            <Link
              href="/plan"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-tertiary hover:underline"
            >
              <span>Review AI Proposal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </section>

          {/* Recent Sessions Table */}
          <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Recent Sessions</h2>
              <div className="inline-flex gap-1">
                {(["all", "strength", "cardio"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                      filter === f
                        ? "bg-primary-tint text-primary"
                        : "text-secondary hover:bg-surface-low"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-outline-variant">
              {filteredSessions.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-on-surface">{s.title}</div>
                    <div className="text-secondary font-mono-tabular">
                      {s.date} · {s.duration} · {s.hr}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-surface-low font-medium text-on-surface">
                      {s.effort}
                    </span>
                    {s.safe && <CheckCircle2 className="w-4 h-4 text-success" />}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
