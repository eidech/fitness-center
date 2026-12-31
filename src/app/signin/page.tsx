import React from "react";
import Link from "next/link";
import { Dumbbell, ShieldCheck } from "lucide-react";
import { signIn } from "@/lib/auth";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="max-w-sm w-full bg-surface-card border border-outline-variant rounded-2xl p-6 space-y-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center">
            <Dumbbell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-on-surface">
              Fitness Center
            </h1>
            <p className="text-xs text-secondary">Invite-only Google OAuth</p>
          </div>
        </div>

        <p className="text-xs text-on-surface-variant leading-relaxed">
          Sign in with an approved Google account to access your workout plans, safety
          guardrails, Apple Watch sync, and remote Gemini MCP server.
        </p>

        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/plan" });
          }}
        >
          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors"
          >
            Continue with Google
          </button>
        </form>

        <div className="pt-3 border-t border-outline-variant flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 text-success font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> Allowlist Protected
          </span>
          <Link href="/plan" className="text-tertiary font-semibold hover:underline">
            Preview App →
          </Link>
        </div>
      </div>
    </div>
  );
}
