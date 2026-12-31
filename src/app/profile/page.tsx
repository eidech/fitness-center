"use client";

import React, { useState } from "react";
import {
  Target,
  ShieldCheck,
  KeyRound,
  Watch,
  Copy,
  Check,
  Users,
  RefreshCw,
} from "lucide-react";
import { DEMO_PROFILE } from "@/lib/demo-data";

const GOALS = [
  { id: "hypertrophy", label: "Hypertrophy" },
  { id: "strength", label: "Strength" },
  { id: "endurance", label: "Endurance" },
  { id: "longevity", label: "Longevity" },
] as const;

export default function ProfilePage() {
  const [goal, setGoal] = useState(DEMO_PROFILE.primaryGoal);
  const [effortDisplay, setEffortDisplay] = useState(DEMO_PROFILE.effortDisplay);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [allowlist, setAllowlist] = useState([
    "you@example.com",
  ]);

  const appOrigin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL ?? "https://fit.example.com";
  const mcpEndpoint = `${appOrigin}/api/mcp`;
  const appleHealthEndpoint = `${appOrigin}/api/integrations/apple-health`;
  const shortcutHref = `shortcuts://run-shortcut?name=${encodeURIComponent(
    DEMO_PROFILE.appleShortcutName
  )}`;

  function copyValue(key: string, val: string) {
    void navigator.clipboard?.writeText(val);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1800);
  }

  function addAllowlistEmail(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = inviteEmail.trim().toLowerCase();
    if (!cleaned || allowlist.includes(cleaned)) return;
    setAllowlist((prev) => [...prev, cleaned]);
    setInviteEmail("");
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* User Header */}
      <div className="p-5 rounded-2xl bg-surface-card border border-outline-variant flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary font-display font-bold text-lg flex items-center justify-center">
            DU
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-on-surface">
              {DEMO_PROFILE.name}
            </h1>
            <div className="text-xs text-secondary">
              {DEMO_PROFILE.email} · Google OAuth · Admin
            </div>
          </div>
        </div>
      </div>

      {/* Training Goals */}
      <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-4">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-primary" />
          <h2 className="font-display font-bold text-lg">Training Goals</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {GOALS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGoal(g.id)}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                goal === g.id
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-low border-outline-variant text-on-surface hover:bg-surface-mid"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
        <div className="text-xs text-on-surface-variant">
          Secondary Focus: <strong className="text-on-surface">{DEMO_PROFILE.secondaryFocus}</strong> ·{" "}
          Target: <strong className="text-on-surface">{DEMO_PROFILE.weeklyTargetSessions} sessions / week</strong>.
          Gemini adapts rep ranges, volume, and progression to this goal within your safety guardrails.
        </div>
      </section>

      {/* Structured Safety Guardrails (Hard Enforced) */}
      <section className="p-5 rounded-2xl bg-surface-card border border-primary/25 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-success" />
            <h2 className="font-display font-bold text-lg">
              Safety Guardrails (Hard Enforced)
            </h2>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container text-[11px] font-semibold">
            Active
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-surface-low">
            <div className="text-secondary font-semibold">Effort Cap</div>
            <div className="font-semibold text-on-surface mt-0.5">
              2+ reps left (RPE ≤ {DEMO_PROFILE.guardrails.maxRpe} · Never to failure)
            </div>
          </div>
          <div className="p-3 rounded-xl bg-surface-low">
            <div className="text-secondary font-semibold">Minimum Rep Floor</div>
            <div className="font-semibold text-on-surface mt-0.5">
              ≥ {DEMO_PROFILE.guardrails.minRepFloor} reps (Avoid maximal 1–5RM strain)
            </div>
          </div>
          <div className="p-3 rounded-xl bg-surface-low">
            <div className="text-secondary font-semibold">Minimum Rest &amp; Cardio Cap</div>
            <div className="font-semibold text-on-surface mt-0.5">
              ≥ {DEMO_PROFILE.guardrails.minRestSeconds}s rest · HR ≤{" "}
              {DEMO_PROFILE.guardrails.cardioMaxHrBpm} bpm ({DEMO_PROFILE.guardrails.cardioTargetZones})
            </div>
          </div>
          <div className="p-3 rounded-xl bg-surface-low">
            <div className="text-secondary font-semibold">Excluded Modalities</div>
            <div className="font-semibold text-on-surface mt-0.5">
              Heavy Isometrics · Valsalva Max Lifts
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-outline-variant text-xs">
          <span className="font-semibold text-secondary">Effort Display Preference</span>
          <div className="inline-flex rounded-lg border border-outline-variant p-0.5 bg-surface-low">
            <button
              type="button"
              onClick={() => setEffortDisplay("plain_english")}
              className={`px-2.5 py-1 rounded-md font-semibold ${
                effortDisplay === "plain_english"
                  ? "bg-primary text-on-primary"
                  : "text-secondary"
              }`}
            >
              Plain English (Reps Left)
            </button>
            <button
              type="button"
              onClick={() => setEffortDisplay("rpe")}
              className={`px-2.5 py-1 rounded-md font-semibold ${
                effortDisplay === "rpe" ? "bg-primary text-on-primary" : "text-secondary"
              }`}
            >
              Numeric RPE
            </button>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-warning-container/45 border border-warning/20 text-xs text-on-warning-container">
          <div className="font-semibold mb-0.5">Medical &amp; Injury Notes (Read by Gemini via MCP)</div>
          <p>{DEMO_PROFILE.medicalNotes}</p>
        </div>
      </section>

      {/* Equipment Profile */}
      <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
        <h2 className="font-display font-bold text-lg">Equipment Profile</h2>
        <div className="flex flex-wrap gap-2">
          {DEMO_PROFILE.equipment.map((eq) => (
            <span
              key={eq}
              className="px-3 py-1.5 rounded-full bg-surface-low border border-outline-variant text-xs font-semibold text-on-surface"
            >
              {eq}
            </span>
          ))}
        </div>
      </section>

      {/* Remote MCP Connection & Apple Watch Webhook */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-tertiary" />
            <h2 className="font-display font-bold text-base">Remote MCP Connection</h2>
          </div>
          <p className="text-xs text-on-surface-variant">
            Connect Gemini over HTTPS (Streamable HTTP) using your per-user Bearer token.
          </p>
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-low border border-outline-variant font-mono-tabular text-[11px]">
            <span className="truncate">{mcpEndpoint}</span>
            <button
              type="button"
              onClick={() => copyValue("mcp", mcpEndpoint)}
              className="p-1.5 rounded-lg hover:bg-surface-card text-secondary shrink-0"
            >
              {copiedField === "mcp" ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </section>

        <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Watch className="w-4 h-4 text-primary" />
              <h2 className="font-display font-bold text-base">Apple Watch &amp; Health Sync</h2>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-low border border-outline-variant font-mono-tabular text-[11px]">
            <span className="truncate">{appleHealthEndpoint}</span>
            <button
              type="button"
              onClick={() => copyValue("ah", appleHealthEndpoint)}
              className="p-1.5 rounded-lg hover:bg-surface-card text-secondary shrink-0"
            >
              {copiedField === "ah" ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <a
            href={shortcutHref}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary-tint text-primary text-xs font-semibold hover:bg-primary/15 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync from Watch (iOS Shortcut)</span>
          </a>
        </section>
      </div>

      {/* Admin Invite Allowlist */}
      <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-secondary" />
          <h2 className="font-display font-bold text-lg">Admin Invite Allowlist</h2>
        </div>
        <p className="text-xs text-on-surface-variant">
          Only Google accounts on this list can sign in to Fitness Center.
        </p>
        <form onSubmit={addAllowlistEmail} className="flex gap-2">
          <input
            type="email"
            placeholder="friend@example.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            className="flex-1 rounded-xl border border-outline-variant bg-surface-low px-3.5 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
          >
            Invite
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {allowlist.map((email) => (
            <span
              key={email}
              className="px-3 py-1 rounded-full bg-surface-low border border-outline-variant text-xs font-mono-tabular"
            >
              {email}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
