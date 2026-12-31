"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Play,
  Check,
  X,
  SlidersHorizontal,
  ArrowRight,
  Target,
  Watch,
  Dumbbell,
} from "lucide-react";
import { DEMO_PROFILE, DEMO_WEEKLY_PLAN, DEMO_AI_PROPOSAL } from "@/lib/demo-data";
import { SafetyVerifiedBadge } from "@/components/SafetyBadge";

export default function PlanPage() {
  const [proposalStatus, setProposalStatus] = useState(DEMO_AI_PROPOSAL.status);
  const [saving, setSaving] = useState(false);

  async function resolveProposal(action: "accepted" | "tweaked" | "rejected") {
    setSaving(true);
    try {
      await fetch("/api/proposals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalId: DEMO_AI_PROPOSAL.id, action }),
      });
      setProposalStatus(action);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header with prominent Training Goal + One-Button Quick Plan CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-tint text-primary text-xs font-semibold">
              <Target className="w-3.5 h-3.5" />
              Goal: {DEMO_PROFILE.primaryGoal[0].toUpperCase() + DEMO_PROFILE.primaryGoal.slice(1)} +{" "}
              {DEMO_PROFILE.secondaryFocus} · {DEMO_PROFILE.weeklyTargetSessions}x/wk
            </span>
            <Link
              href="/profile"
              className="text-xs font-medium text-tertiary hover:underline"
            >
              Adjust goal
            </Link>
          </div>
          <h1 className="font-display font-bold text-2xl md:text-3xl tracking-tight text-on-surface">
            Hypertrophy Block · Week 3 of 6
          </h1>
        </div>

        <Link
          href="/quick-plan"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-primary text-on-primary font-semibold text-sm shadow-sm hover:bg-primary-container transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          <span>Plan Today&apos;s Workout</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Main Responsive 2-Column Workspace (Calendar + Right-hand AI Proposals Drawer) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Center: Quick Plan Callout (mobile) + Weekly Calendar */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          {/* Arrived at the gym banner */}
          <div className="p-4 rounded-2xl bg-surface-card border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-on-surface">
                At the gym right now?
              </div>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Pick your available time in 15-minute increments and generate a safety-verified session immediately.
              </p>
            </div>
            <Link
              href="/quick-plan"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary-tint text-primary font-semibold text-xs hover:bg-primary/15 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Quick Plan (15–90m)</span>
            </Link>
          </div>

          {/* 7-Day Weekly Schedule */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-lg text-on-surface">
                This Week&apos;s Schedule
              </h2>
              <Link
                href="/workout/cardio"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-tertiary hover:underline"
              >
                <Watch className="w-3.5 h-3.5" />
                <span>Sync Apple Watch Cardio</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DEMO_WEEKLY_PLAN.map((slot) => {
                const isToday = slot.status === "today";
                const isDone = slot.status === "completed";
                return (
                  <div
                    key={slot.day}
                    className={`p-4 rounded-2xl border transition-colors ${
                      isToday
                        ? "bg-surface-card border-primary ring-1 ring-primary/20"
                        : "bg-surface-card border-outline-variant"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-xs font-semibold text-secondary">
                          {slot.day} · {slot.date}
                        </span>
                        {isToday && (
                          <span className="px-2 py-0.5 rounded-full bg-primary-tint text-primary text-[11px] font-semibold">
                            Today
                          </span>
                        )}
                      </div>
                      {isDone && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success">
                          <Check className="w-3.5 h-3.5" /> Done
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {slot.type === "cardio" ? (
                        <Watch className="w-4 h-4 text-tertiary shrink-0" />
                      ) : (
                        <Dumbbell className="w-4 h-4 text-primary shrink-0" />
                      )}
                      <div className="font-semibold text-sm text-on-surface">{slot.title}</div>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs text-on-surface-variant">
                      <span className="font-mono-tabular">{slot.duration}</span>
                      <span>{slot.effort}</span>
                    </div>

                    {isToday && (
                      <Link
                        href="/workout"
                        className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Start Workout</span>
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right-Hand Column: Gemini AI Proposals Review Drawer */}
        <aside className="lg:col-span-5 xl:col-span-4 space-y-4">
          <div className="p-5 rounded-2xl bg-surface-card border border-tertiary/25 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container text-[11px] font-semibold uppercase tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-tertiary" />
                <span>Gemini AI Proposal</span>
              </div>
              <span className="text-xs font-medium text-secondary capitalize">
                {proposalStatus}
              </span>
            </div>

            <div>
              <h3 className="font-display font-bold text-lg text-on-surface">
                {DEMO_AI_PROPOSAL.title}
              </h3>
              <p className="text-xs text-on-surface-variant leading-relaxed mt-1.5">
                {DEMO_AI_PROPOSAL.rationale}
              </p>
            </div>

            <SafetyVerifiedBadge checks={DEMO_AI_PROPOSAL.safetyChecks} />

            {/* Before vs After Diff */}
            <div className="space-y-2 pt-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                Proposed Changes (Before → After)
              </div>
              {DEMO_AI_PROPOSAL.diffs.map((d) => (
                <div
                  key={d.exercise}
                  className="p-3 rounded-xl bg-surface-low border border-outline-variant/70 space-y-1"
                >
                  <div className="text-xs font-semibold text-on-surface">{d.exercise}</div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono-tabular">
                    <span className="text-secondary line-through">{d.before}</span>
                    <ArrowRight className="w-3 h-3 text-tertiary" />
                    <span className="text-primary font-semibold">{d.after}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Accept / Tweak / Reject Actions */}
            {proposalStatus === "pending" ? (
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => resolveProposal("accepted")}
                  className="inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Accept</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => resolveProposal("tweaked")}
                  className="inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-surface-low border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-mid transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Tweak</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => resolveProposal("rejected")}
                  className="inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-error-container/60 text-on-error-container text-xs font-semibold hover:bg-error-container transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-success-container/70 text-on-success-container text-xs font-semibold flex items-center justify-between">
                <span>Proposal {proposalStatus}.</span>
                <button
                  type="button"
                  onClick={() => setProposalStatus("pending")}
                  className="underline text-[11px]"
                >
                  Undo
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
