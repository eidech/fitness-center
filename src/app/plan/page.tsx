"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Check,
  X,
  SlidersHorizontal,
  ArrowRight,
  Target,
  Watch,
  Dumbbell,
  Play,
} from "lucide-react";
import { SafetyVerifiedBadge } from "@/components/SafetyBadge";
import type { ProposedWorkout } from "@/lib/guardrails";

interface ProfileSummary {
  primaryGoal: string;
  secondaryFocus: string;
  weeklyTargetSessions: number;
}

interface ProposalRecord {
  id: string;
  title: string;
  status: "pending" | "accepted" | "tweaked" | "rejected";
  rationale: string;
  safetyVerified: boolean;
  safetyChecks: string[];
  diffs: Array<{ exercise: string; before: string; after: string }>;
  proposedWorkoutPayload?: ProposedWorkout | null;
}

interface WorkoutRecord {
  id: string;
  title: string;
  type: "strength" | "cardio" | "combo";
  status: "planned" | "in_progress" | "completed";
  durationMinutes?: number | null;
  createdAt: string;
}

export default function PlanPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileSummary | null>(null);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [profRes, propRes, workRes] = await Promise.all([
          fetch("/api/profile"),
          fetch("/api/proposals"),
          fetch("/api/workouts"),
        ]);
        if (profRes.ok) {
          const data = await profRes.json();
          if (data.profile) setProfile(data.profile);
        }
        if (propRes.ok) {
          const data = await propRes.json();
          if (Array.isArray(data.proposals)) setProposals(data.proposals);
        }
        if (workRes.ok) {
          const data = await workRes.json();
          if (Array.isArray(data.workouts)) setWorkouts(data.workouts);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function resolveProposal(
    proposalId: string,
    action: "accepted" | "tweaked" | "rejected"
  ) {
    setSavingId(proposalId);
    try {
      const res = await fetch("/api/proposals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalId, action }),
      });
      if (res.ok) {
        setProposals((prev) =>
          prev.map((p) => (p.id === proposalId ? { ...p, status: action } : p))
        );
      }
    } finally {
      setSavingId(null);
    }
  }

  function startProposalWorkout(proposal: ProposalRecord) {
    if (!proposal.proposedWorkoutPayload) return;
    window.sessionStorage.setItem(
      "fc_active_quick_plan",
      JSON.stringify(proposal.proposedWorkoutPayload)
    );
    router.push("/workout?from=proposal");
  }

  const goalLabel = profile
    ? `${profile.primaryGoal[0].toUpperCase() + profile.primaryGoal.slice(1)} + ${profile.secondaryFocus} · ${profile.weeklyTargetSessions}x/wk`
    : "Loading training goal...";

  const activeProposal = proposals.find((p) => p.status === "pending") ?? proposals[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Header with Training Goal + One-Button Quick Plan CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-tint text-primary text-xs font-semibold">
              <Target className="w-3.5 h-3.5" />
              Goal: {goalLabel}
            </span>
            <Link
              href="/profile"
              className="text-xs font-medium text-tertiary hover:underline"
            >
              Adjust goal &amp; guardrails
            </Link>
          </div>
          <h1 className="font-display font-bold text-2xl md:text-3xl tracking-tight text-on-surface">
            Training Plan &amp; AI Proposals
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

      {/* Main Responsive 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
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

          {/* Real Workouts List or Clean Empty State */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-lg text-on-surface">
                Recent &amp; Scheduled Workouts
              </h2>
              <Link
                href="/workout/cardio"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-tertiary hover:underline"
              >
                <Watch className="w-3.5 h-3.5" />
                <span>Apple Watch Cardio Sync</span>
              </Link>
            </div>

            {loading ? (
              <div className="p-6 rounded-2xl bg-surface-card border border-outline-variant text-xs text-secondary">
                Loading your workouts...
              </div>
            ) : workouts.length === 0 ? (
              <div className="p-6 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
                <div className="font-display font-semibold text-base text-on-surface">
                  No workouts logged yet
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Tap <strong>Plan Today&apos;s Workout</strong> to generate your first safety-verified session, or connect Gemini to your Remote MCP endpoint in{" "}
                  <Link href="/profile" className="text-tertiary font-semibold hover:underline">
                    Profile
                  </Link>{" "}
                  to build a weekly plan.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href="/quick-plan"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate First Workout</span>
                  </Link>
                  <Link
                    href="/workout"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-low border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-mid"
                  >
                    <Dumbbell className="w-3.5 h-3.5" />
                    <span>Start Blank Workout</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {workouts.slice(0, 8).map((w) => (
                  <Link
                    key={w.id}
                    href={`/sessions/${w.type === "cardio" ? "cardio" : "strength"}/${w.id}`}
                    className="p-4 rounded-2xl bg-surface-card border border-outline-variant hover:border-primary/40 transition-colors space-y-2 block"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-tabular text-secondary">
                        {new Date(w.createdAt).toLocaleDateString([], {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success capitalize">
                        <Check className="w-3.5 h-3.5" /> {w.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {w.type === "cardio" ? (
                        <Watch className="w-4 h-4 text-tertiary shrink-0" />
                      ) : (
                        <Dumbbell className="w-4 h-4 text-primary shrink-0" />
                      )}
                      <div className="font-semibold text-sm text-on-surface">{w.title}</div>
                    </div>
                    <div className="text-xs text-secondary font-mono-tabular">
                      {w.durationMinutes ? `${w.durationMinutes} min` : "—"} · View log →
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right-Hand Column: Gemini AI Proposals Drawer */}
        <aside className="lg:col-span-5 xl:col-span-4 space-y-4">
          {activeProposal ? (
            <div className="p-5 rounded-2xl bg-surface-card border border-tertiary/25 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container text-[11px] font-semibold uppercase tracking-wide">
                  <Sparkles className="w-3.5 h-3.5 text-tertiary" />
                  <span>Gemini AI Proposal</span>
                </div>
                <span className="text-xs font-medium text-secondary capitalize">
                  {activeProposal.status}
                </span>
              </div>

              <div>
                <h3 className="font-display font-bold text-lg text-on-surface">
                  {activeProposal.title}
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed mt-1.5">
                  {activeProposal.rationale}
                </p>
              </div>

              {activeProposal.safetyVerified && (
                <SafetyVerifiedBadge checks={activeProposal.safetyChecks} />
              )}

              {activeProposal.diffs.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                    Proposed Changes (Before → After)
                  </div>
                  {activeProposal.diffs.map((d) => (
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
              )}

              {activeProposal.diffs.length === 0 &&
                activeProposal.proposedWorkoutPayload?.exercises &&
                activeProposal.proposedWorkoutPayload.exercises.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                      Workout Exercises
                    </div>
                    {activeProposal.proposedWorkoutPayload.exercises.map((ex) => (
                      <div
                        key={ex.name}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-low border border-outline-variant/70 text-xs"
                      >
                        <span className="font-semibold text-on-surface">{ex.name}</span>
                        <span className="font-mono-tabular text-secondary shrink-0">
                          {ex.workingSets} × {ex.targetReps}
                          {ex.targetWeightLbs ? ` @ ${ex.targetWeightLbs} lbs` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

              {activeProposal.status === "pending" && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={savingId === activeProposal.id}
                    onClick={() => void resolveProposal(activeProposal.id, "accepted")}
                    className="inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Accept</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingId === activeProposal.id}
                    onClick={() => void resolveProposal(activeProposal.id, "tweaked")}
                    className="inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-surface-low border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-mid transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Tweak</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingId === activeProposal.id}
                    onClick={() => void resolveProposal(activeProposal.id, "rejected")}
                    className="inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-error-container/60 text-on-error-container text-xs font-semibold hover:bg-error-container transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              )}

              {activeProposal.status === "accepted" &&
                activeProposal.proposedWorkoutPayload && (
                  <button
                    type="button"
                    onClick={() => startProposalWorkout(activeProposal)}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    <span>Start This Workout</span>
                  </button>
                )}
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container text-[11px] font-semibold uppercase tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-tertiary" />
                <span>AI Proposals Inbox</span>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                No pending proposals yet. When Gemini proposes a workout update via your Remote MCP server (<code>propose_plan_update</code>), it will appear here with a deterministic <strong>Safety Verified</strong> check for your approval.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
