import React from "react";
import { ShieldCheck, AlertTriangle } from "lucide-react";

export function SafetyVerifiedBadge({
  checks,
  compact = false,
}: {
  checks?: string[];
  compact?: boolean;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-xs font-semibold">
      <ShieldCheck className="w-3.5 h-3.5 text-success shrink-0" />
      <span>Safety Verified</span>
      {!compact && checks && checks.length > 0 && (
        <span className="font-normal text-success">· {checks.join(" · ")}</span>
      )}
    </div>
  );
}

export function GuardrailBanner({
  text,
  variant = "safe",
}: {
  text: string;
  variant?: "safe" | "warning";
}) {
  const isWarning = variant === "warning";
  return (
    <div
      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
        isWarning
          ? "bg-warning-container/80 border-warning/20 text-on-warning-container"
          : "bg-primary-tint border-primary/15 text-on-primary-tint"
      }`}
    >
      {isWarning ? (
        <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
      ) : (
        <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
      )}
      <span>{text}</span>
    </div>
  );
}
