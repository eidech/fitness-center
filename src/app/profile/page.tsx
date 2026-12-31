"use client";

import React, { useEffect, useState } from "react";
import {
  Target,
  ShieldCheck,
  KeyRound,
  Watch,
  Copy,
  Check,
  Users,
  RefreshCw,
  Plus,
  Trash2,
  Save,
} from "lucide-react";
import { DEMO_PROFILE, type DemoUserProfile } from "@/lib/demo-data";

const GOALS = [
  { id: "hypertrophy", label: "Hypertrophy" },
  { id: "strength", label: "Strength" },
  { id: "endurance", label: "Endurance" },
  { id: "longevity", label: "Longevity" },
] as const;

interface ApiTokenItem {
  id: string;
  name: string;
  scope: "mcp" | "apple_health";
  tokenPrefix: string;
  lastUsedAt?: string | null;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<DemoUserProfile | null>(null);
  const updateProfile = (fn: (p: DemoUserProfile) => DemoUserProfile) =>
    setProfile((prev) => (prev ? fn(prev) : prev));
  const [allowlist, setAllowlist] = useState<string[]>([]);
  const [tokens, setTokens] = useState<ApiTokenItem[]>([]);
  const [newlyCreatedToken, setNewlyCreatedToken] = useState<{
    scope: string;
    rawToken: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [newEquipment, setNewEquipment] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const appOrigin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL ?? "https://fit.example.com";
  const mcpEndpoint = `${appOrigin}/api/mcp`;
  const appleHealthEndpoint = `${appOrigin}/api/integrations/apple-health`;
  const shortcutHref = `shortcuts://run-shortcut?name=${encodeURIComponent(
    profile?.appleShortcutName ?? "Sync Fitness Center"
  )}`;

  useEffect(() => {
    void (async () => {
      try {
        const [profRes, tokRes] = await Promise.all([
          fetch("/api/profile"),
          fetch("/api/tokens"),
        ]);
        if (profRes.ok) {
          const data = await profRes.json();
          if (data.profile) setProfile(data.profile);
          if (Array.isArray(data.allowlist)) setAllowlist(data.allowlist);
        }
        if (tokRes.ok) {
          const data = await tokRes.json();
          if (Array.isArray(data.tokens)) setTokens(data.tokens);
        }
      } catch {
        // Fallback to starter state
      }
    })();
  }, []);

  function copyValue(key: string, val: string) {
    void navigator.clipboard?.writeText(val);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1800);
  }

  async function saveProfile(extra?: Record<string, unknown>) {
    if (!profile) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primaryGoal: profile.primaryGoal,
          secondaryFocus: profile.secondaryFocus,
          weeklyTargetSessions: profile.weeklyTargetSessions,
          effortDisplay: profile.effortDisplay,
          equipment: profile.equipment,
          medicalNotes: profile.medicalNotes,
          appleShortcutName: profile.appleShortcutName,
          guardrails: profile.guardrails,
          ...extra,
        }),
      });
      if (res.ok) {
        setSavedMsg("Profile & safety guardrails saved.");
        setTimeout(() => setSavedMsg(null), 2500);
      }
    } finally {
      setSaving(false);
    }
  }

  async function createToken(scope: "mcp" | "apple_health") {
    const name = scope === "mcp" ? "Gemini Remote MCP" : "Apple Watch Shortcut";
    const res = await fetch("/api/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, scope }),
    });
    if (res.ok) {
      const data = await res.json();
      setNewlyCreatedToken({ scope, rawToken: data.rawToken });
      setTokens((prev) => [
        {
          id: data.id,
          name: data.name,
          scope: data.scope,
          tokenPrefix: data.tokenPrefix,
        },
        ...prev,
      ]);
    }
  }

  async function revokeToken(tokenId: string) {
    await fetch("/api/tokens", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tokenId }),
    });
    setTokens((prev) => prev.filter((t) => t.id !== tokenId));
  }

  async function addAllowlistEmail(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = inviteEmail.trim().toLowerCase();
    if (!cleaned || allowlist.includes(cleaned)) return;
    setAllowlist((prev) => [...prev, cleaned]);
    setInviteEmail("");
    await saveProfile({ addAllowedEmail: cleaned });
  }

  function addEquipmentItem(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    const cleaned = newEquipment.trim();
    if (!cleaned || profile.equipment.includes(cleaned)) return;
    setProfile((prev) => (prev ? { ...prev, equipment: [...prev.equipment, cleaned] } : prev));
    setNewEquipment("");
  }

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto p-6 rounded-2xl bg-surface-card border border-outline-variant text-xs text-secondary">
        Loading your profile and safety guardrails...
      </div>
    );
  }

  const initials = profile.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* User Header + Save Bar */}
      <div className="p-5 rounded-2xl bg-surface-card border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary font-display font-bold text-lg flex items-center justify-center">
            {initials || "DU"}
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-on-surface">
              {profile.name}
            </h1>
            <div className="text-xs text-secondary">
              {profile.email} · Google OAuth · {profile.role}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void saveProfile()}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Saving..." : "Save Changes"}</span>
        </button>
      </div>

      {savedMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-success-container text-on-success-container text-xs font-semibold">
          {savedMsg}
        </div>
      )}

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
              onClick={() => updateProfile((p) => ({ ...p, primaryGoal: g.id }))}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                profile.primaryGoal === g.id
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-low border-outline-variant text-on-surface hover:bg-surface-mid"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-secondary">Secondary Focus</span>
            <input
              type="text"
              value={profile.secondaryFocus}
              onChange={(e) =>
                updateProfile((p) => ({ ...p, secondaryFocus: e.target.value }))
              }
              className="w-full rounded-xl border border-outline-variant bg-surface-low px-3 py-2 text-on-surface"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-secondary">Weekly Target Sessions</span>
            <input
              type="number"
              min={1}
              max={14}
              value={profile.weeklyTargetSessions}
              onChange={(e) =>
                updateProfile((p) => ({
                  ...p,
                  weeklyTargetSessions: Math.max(1, Number(e.target.value) || 1),
                }))
              }
              className="w-full rounded-xl border border-outline-variant bg-surface-low px-3 py-2 font-mono-tabular text-on-surface"
            />
          </label>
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
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={profile.guardrails.enabled}
              onChange={(e) =>
                updateProfile((p) => ({
                  ...p,
                  guardrails: { ...p.guardrails, enabled: e.target.checked },
                }))
              }
              className="accent-primary"
            />
            <span>Enabled</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1 p-3 rounded-xl bg-surface-low">
            <span className="text-secondary font-semibold">
              Effort Cap (Max RPE · 7.5 = 2+ reps left)
            </span>
            <input
              type="number"
              step={0.5}
              min={5}
              max={10}
              value={profile.guardrails.maxRpe}
              onChange={(e) =>
                updateProfile((p) => ({
                  ...p,
                  guardrails: { ...p.guardrails, maxRpe: Number(e.target.value) || 7.5 },
                }))
              }
              className="w-full rounded-lg border border-outline-variant bg-surface-card px-2.5 py-1.5 font-mono-tabular"
            />
          </label>

          <label className="space-y-1 p-3 rounded-xl bg-surface-low">
            <span className="text-secondary font-semibold">Minimum Rep Floor</span>
            <input
              type="number"
              min={1}
              max={20}
              value={profile.guardrails.minRepFloor}
              onChange={(e) =>
                updateProfile((p) => ({
                  ...p,
                  guardrails: { ...p.guardrails, minRepFloor: Number(e.target.value) || 8 },
                }))
              }
              className="w-full rounded-lg border border-outline-variant bg-surface-card px-2.5 py-1.5 font-mono-tabular"
            />
          </label>

          <label className="space-y-1 p-3 rounded-xl bg-surface-low">
            <span className="text-secondary font-semibold">Minimum Rest (seconds)</span>
            <input
              type="number"
              step={15}
              min={30}
              max={300}
              value={profile.guardrails.minRestSeconds}
              onChange={(e) =>
                updateProfile((p) => ({
                  ...p,
                  guardrails: { ...p.guardrails, minRestSeconds: Number(e.target.value) || 90 },
                }))
              }
              className="w-full rounded-lg border border-outline-variant bg-surface-card px-2.5 py-1.5 font-mono-tabular"
            />
          </label>

          <label className="space-y-1 p-3 rounded-xl bg-surface-low">
            <span className="text-secondary font-semibold">Cardio Max HR Cap (bpm)</span>
            <input
              type="number"
              min={90}
              max={210}
              value={profile.guardrails.cardioMaxHrBpm}
              onChange={(e) =>
                updateProfile((p) => ({
                  ...p,
                  guardrails: { ...p.guardrails, cardioMaxHrBpm: Number(e.target.value) || 142 },
                }))
              }
              className="w-full rounded-lg border border-outline-variant bg-surface-card px-2.5 py-1.5 font-mono-tabular"
            />
          </label>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-outline-variant text-xs">
          <span className="font-semibold text-secondary">Effort Display Preference</span>
          <div className="inline-flex rounded-lg border border-outline-variant p-0.5 bg-surface-low">
            <button
              type="button"
              onClick={() => updateProfile((p) => ({ ...p, effortDisplay: "plain_english" }))}
              className={`px-2.5 py-1 rounded-md font-semibold ${
                profile.effortDisplay === "plain_english"
                  ? "bg-primary text-on-primary"
                  : "text-secondary"
              }`}
            >
              Plain English (Reps Left)
            </button>
            <button
              type="button"
              onClick={() => updateProfile((p) => ({ ...p, effortDisplay: "rpe" }))}
              className={`px-2.5 py-1 rounded-md font-semibold ${
                profile.effortDisplay === "rpe"
                  ? "bg-primary text-on-primary"
                  : "text-secondary"
              }`}
            >
              Numeric RPE
            </button>
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <label className="font-semibold text-on-warning-container">
            Medical &amp; Injury Notes (Stored Privately in Postgres · Read by Gemini via MCP)
          </label>
          <textarea
            rows={3}
            value={profile.medicalNotes}
            onChange={(e) =>
              updateProfile((p) => ({ ...p, medicalNotes: e.target.value }))
            }
            className="w-full rounded-xl border border-warning/25 bg-warning-container/35 px-3.5 py-2.5 text-on-surface"
          />
        </div>
      </section>

      {/* Equipment Profile */}
      <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
        <h2 className="font-display font-bold text-lg">Equipment Profile</h2>
        <div className="flex flex-wrap gap-2">
          {profile.equipment.map((eq) => (
            <button
              key={eq}
              type="button"
              onClick={() =>
                updateProfile((p) => ({
                  ...p,
                  equipment: p.equipment.filter((item) => item !== eq),
                }))
              }
              className="px-3 py-1.5 rounded-full bg-surface-low border border-outline-variant text-xs font-semibold text-on-surface hover:bg-error-container/50"
              title="Click to remove"
            >
              {eq} ×
            </button>
          ))}
        </div>
        <form onSubmit={addEquipmentItem} className="flex gap-2">
          <input
            type="text"
            placeholder="Add equipment (e.g. Cable Machine)"
            value={newEquipment}
            onChange={(e) => setNewEquipment(e.target.value)}
            className="flex-1 rounded-xl border border-outline-variant bg-surface-low px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-surface-low border border-outline-variant text-xs font-semibold hover:bg-surface-mid"
          >
            Add
          </button>
        </form>
      </section>

      {/* Newly Generated Token Banner (Shown Once) */}
      {newlyCreatedToken && (
        <div className="p-4 rounded-2xl bg-tertiary-container border border-tertiary/30 space-y-2">
          <div className="text-xs font-bold text-on-tertiary-container">
            New {newlyCreatedToken.scope === "mcp" ? "MCP" : "Apple Health"} Bearer Token (copy now — shown once):
          </div>
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-card font-mono-tabular text-xs">
            <span className="truncate">{newlyCreatedToken.rawToken}</span>
            <button
              type="button"
              onClick={() => copyValue("newTok", newlyCreatedToken.rawToken)}
              className="px-2.5 py-1 rounded-lg bg-primary text-on-primary text-xs font-semibold shrink-0"
            >
              {copiedField === "newTok" ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}

      {/* Remote MCP Connection & Apple Watch Webhook */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-tertiary" />
              <h2 className="font-display font-bold text-base">Remote MCP Connection</h2>
            </div>
            <button
              type="button"
              onClick={() => void createToken("mcp")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-tertiary-container text-on-tertiary-container text-[11px] font-semibold"
            >
              <Plus className="w-3 h-3" /> New Key
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-low border border-outline-variant font-mono-tabular text-[11px]">
            <span className="truncate">{mcpEndpoint}</span>
            <button
              type="button"
              onClick={() => copyValue("mcp", mcpEndpoint)}
              className="p-1.5 rounded-lg hover:bg-surface-card text-secondary shrink-0"
            >
              {copiedField === "mcp" ? (
                <Check className="w-3.5 h-3.5 text-success" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
          <div className="space-y-1.5">
            {tokens
              .filter((t) => t.scope === "mcp")
              .map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-surface-low"
                >
                  <span className="font-mono-tabular text-secondary">{t.tokenPrefix}••••</span>
                  <button
                    type="button"
                    onClick={() => void revokeToken(t.id)}
                    className="text-error hover:underline inline-flex items-center gap-1 text-[11px]"
                  >
                    <Trash2 className="w-3 h-3" /> Revoke
                  </button>
                </div>
              ))}
          </div>
        </section>

        <section className="p-5 rounded-2xl bg-surface-card border border-outline-variant space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Watch className="w-4 h-4 text-primary" />
              <h2 className="font-display font-bold text-base">Apple Watch &amp; Health Sync</h2>
            </div>
            <button
              type="button"
              onClick={() => void createToken("apple_health")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-tint text-primary text-[11px] font-semibold"
            >
              <Plus className="w-3 h-3" /> New Key
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-low border border-outline-variant font-mono-tabular text-[11px]">
            <span className="truncate">{appleHealthEndpoint}</span>
            <button
              type="button"
              onClick={() => copyValue("ah", appleHealthEndpoint)}
              className="p-1.5 rounded-lg hover:bg-surface-card text-secondary shrink-0"
            >
              {copiedField === "ah" ? (
                <Check className="w-3.5 h-3.5 text-success" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
          <div className="space-y-1.5">
            {tokens
              .filter((t) => t.scope === "apple_health")
              .map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-surface-low"
                >
                  <span className="font-mono-tabular text-secondary">{t.tokenPrefix}••••</span>
                  <button
                    type="button"
                    onClick={() => void revokeToken(t.id)}
                    className="text-error hover:underline inline-flex items-center gap-1 text-[11px]"
                  >
                    <Trash2 className="w-3 h-3" /> Revoke
                  </button>
                </div>
              ))}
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
