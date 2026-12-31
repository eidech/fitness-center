import React from "react";
import { Dumbbell, ShieldCheck, AlertTriangle } from "lucide-react";
import { signIn } from "@/lib/auth";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const params = await searchParams;
  const isDenied = params.error === "AccessDenied";
  const callbackUrl = params.callbackUrl?.startsWith("/") ? params.callbackUrl : "/plan";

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
            <p className="text-xs text-secondary">Private · Invite-Only Access</p>
          </div>
        </div>

        {isDenied && (
          <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs font-medium flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Access denied. Your Google account is not on the invite allowlist.
            </span>
          </div>
        )}

        <p className="text-xs text-on-surface-variant leading-relaxed">
          Sign in with an approved Google account to access Fitness Center. Uninvited
          accounts are blocked automatically.
        </p>

        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: callbackUrl });
          }}
        >
          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors"
          >
            Continue with Google
          </button>
        </form>

        <div className="pt-3 border-t border-outline-variant flex items-center gap-1.5 text-xs text-success font-medium">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Google OAuth · Allowlist Enforced</span>
        </div>
      </div>
    </div>
  );
}
