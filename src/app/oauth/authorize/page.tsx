import crypto from "crypto";
import React from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { Dumbbell, ShieldCheck, Sparkles, AlertTriangle } from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import { oauthClients, oauthCodes } from "@/db/schema";
import { getCurrentUser } from "@/lib/current-user";
import { hashApiToken } from "@/lib/auth";

export default async function OAuthAuthorizePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) {
    redirect("/signin");
  }

  const clientId = params.client_id ?? "";
  const redirectUri = params.redirect_uri ?? "";
  const responseType = params.response_type ?? "";
  const codeChallenge = params.code_challenge ?? "";
  const codeChallengeMethod = params.code_challenge_method ?? "";
  const state = params.state ?? "";
  const scope = params.scope ?? "mcp";
  const resource = params.resource ?? "";

  let clientName = "MCP Client";
  let validationError: string | null = null;

  if (!clientId || !redirectUri || responseType !== "code") {
    validationError = "Missing or unsupported OAuth parameters (requires response_type=code).";
  } else if (!codeChallenge || codeChallengeMethod !== "S256") {
    validationError = "PKCE with S256 code_challenge_method is required.";
  } else if (isDatabaseConfigured()) {
    const db = getDb();
    const [client] = await db
      .select()
      .from(oauthClients)
      .where(eq(oauthClients.clientId, clientId))
      .limit(1);

    if (!client) {
      validationError = "Unknown OAuth client_id. Client must register via DCR first.";
    } else if (!client.redirectUris.includes(redirectUri)) {
      validationError = "redirect_uri does not match the registered client redirect URIs.";
    } else {
      clientName = client.clientName;
    }
  }

  async function approveAction() {
    "use server";
    const currentUser = await getCurrentUser();
    if (!currentUser || !isDatabaseConfigured()) {
      redirect("/signin");
    }

    const rawCode = crypto.randomBytes(32).toString("base64url");
    const db = getDb();
    await db.insert(oauthCodes).values({
      codeHash: hashApiToken(rawCode),
      userId: currentUser.id,
      clientId,
      redirectUri,
      codeChallenge,
      scope,
      resource: resource || null,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    const target = new URL(redirectUri);
    target.searchParams.set("code", rawCode);
    if (state) target.searchParams.set("state", state);
    redirect(target.toString());
  }

  async function denyAction() {
    "use server";
    const target = new URL(redirectUri);
    target.searchParams.set("error", "access_denied");
    if (state) target.searchParams.set("state", state);
    redirect(target.toString());
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="max-w-md w-full bg-surface-card border border-outline-variant rounded-2xl p-6 space-y-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center">
            <Dumbbell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-on-surface">
              Authorize MCP Access
            </h1>
            <p className="text-xs text-secondary">Signed in as {user.email}</p>
          </div>
        </div>

        {validationError ? (
          <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-medium flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{validationError}</span>
          </div>
        ) : (
          <>
            <div className="p-4 rounded-xl bg-surface-low border border-outline-variant space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-on-surface">
                <Sparkles className="w-4 h-4 text-tertiary" />
                <span>{clientName} wants to connect to Fitness Center</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-on-surface-variant">
                <li>Read your training goals, equipment, medical notes, and safety guardrails</li>
                <li>Read your strength workouts and Apple Watch cardio/health history</li>
                <li>Submit safety-verified workout proposals for your approval</li>
              </ul>
            </div>

            <div className="flex items-center gap-2 text-xs text-success font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Deterministic safety guardrails remain enforced on all proposals.</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <form action={denyAction}>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-surface-low border border-outline-variant text-on-surface text-sm font-semibold hover:bg-surface-mid"
                >
                  Deny
                </button>
              </form>
              <form action={approveAction}>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
                >
                  Approve
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
