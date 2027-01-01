"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Heart,
  Flame,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";

interface ProgressPayload {
  goalLabel: string;
  hasData: boolean;
  kpis: {
    weeklySessions: string;
    streakWeeks: string;
    bpSafePct: string;
    hrCapBreaches: string;
    restingHr: string;
    hrvMs: string;
    zone2Pct: string;
    totalWorkouts: string;
  };
  muscleVolume: Array<{ group: string; sets: number; target: number; status: string }>;
  recentSessions: Array<{
    id: string;
    date: string;
    title: string;
    type: string;
    duration: string;
    effort: string;
    hr: string;
    safe: boolean;
    needsReview?: boolean;
  }>;
}

export default function ProgressPage() {
  const [data, setData] = useState<ProgressPayload | null>(null);
  const [filter, setFilter] = useState<"all" | "strength" | "cardio">("all");

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/progress");
        if (res.ok) {
          const json = (await res.json()) as ProgressPayload;
          setData(json);
        }
      } catch {
        // Ignore network errors
      }
    })();
  }, []);

  const filteredSessions = (data?.recentSessions ?? []).filter((s) =>
    filter === "all" ? true : s.type === filter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-primary-tint text-primary text-xs font-semibold">
            Goal: {data?.goalLabel ?? "Loading..."}
          </span>
          <h1 className="font-display font-bold text-2xl md:text-3xl tracking-tight mt-1.5">
            Progress &amp; Readiness
          </h1>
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
            {data?.kpis.weeklySessions ?? "—"}
          </div>
          <div className="text-xs text-success font-medium mt-0.5">
            {data?.kpis.streakWeeks ?? ""}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-card border border-outline-variant">
          <div className="flex items-center justify-between text-xs font-semibold text-secondary">
            <span>Guardrail Compliance</span>
            <ShieldCheck className="w-4 h-4 text-success" />
          </div>
          <div className="font-display font-bold text-xl mt-2">
            {data?.kpis.bpSafePct ?? "—"}
          </div>
          <div className="text-xs text-success font-medium mt-0.5">
            {data?.kpis.hrCapBreaches ?? ""}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-card border border-outline-variant">
          <div className="flex items-center justify-between text-xs font-semibold text-secondary">
            <span>Apple Watch Heart Health</span>
            <Heart className="w-4 h-4 text-tertiary" />
          </div>
          <div className="font-display font-bold text-xl mt-2 font-mono-tabular">
            {data?.kpis.restingHr ?? "—"}
          </div>
          <div className="text-xs text-on-surface-variant font-mono-tabular mt-0.5">
            HRV {data?.kpis.hrvMs ?? "—"} · {data?.kpis.zone2Pct ?? ""}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-card border border-outline-variant">
          <div className="flex items-center justify-between text-xs font-semibold text-secondary">
            <span>Total Logged</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div className="font-display font-bold text-xl mt-2">
            {data?.kpis.totalWorkouts ?? "—"}
          </div>
          <div className="text-xs text-on-surface-variant mt-0.5">
            Strength &amp; Cardio combined
          </div>
        </div>
      </div>

      {/* Main 2-Column Analytical Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
            <h2 className="font-display font-bold text-lg">
              Weekly Volume &amp; Muscle Readiness
            </h2>
            {!data || data.muscleVolume.length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                Log your first strength workout to see working sets per muscle group and recovery readiness here.
              </p>
            ) : (
              <div className="space-y-3">
                {data.muscleVolume.map((m) => {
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
            )}
          </section>
        </div>

        <div className="lg:col-span-5 space-y-5">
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

            {filteredSessions.length === 0 ? (
              <div className="space-y-3 py-2">
                <p className="text-xs text-on-surface-variant">
                  No sessions logged yet. Start your first workout or sync an Apple Watch cardio session to populate your history.
                </p>
                <Link
                  href="/quick-plan"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Plan Today&apos;s Workout</span>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-outline-variant">
                {filteredSessions.map((s) => (
                  <Link
                    key={s.id}
                    href={`/sessions/${s.type}/${s.id}`}
                    className="py-2.5 px-2 -mx-2 rounded-xl hover:bg-surface-low transition-colors flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-on-surface">{s.title}</div>
                      <div className="text-secondary font-mono-tabular">
                        {s.date} · {s.duration} · {s.hr}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {s.needsReview ? (
                        <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container font-semibold">
                          Add note
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-surface-low font-medium text-on-surface">
                          {s.effort}
                        </span>
                      )}
                      {s.safe && <CheckCircle2 className="w-4 h-4 text-success" />}
                      <ChevronRight className="w-4 h-4 text-secondary" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
