"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  Dumbbell,
  Activity,
  User,
  Sparkles,
  Watch,
  Wifi,
  WifiOff,
  ShieldCheck,
} from "lucide-react";
import { flushOfflineQueue, readOfflineQueue } from "@/lib/offline-queue";

const DESKTOP_NAV = [
  { href: "/plan", label: "Plan & Proposals", icon: Calendar },
  { href: "/quick-plan", label: "Quick Plan", icon: Sparkles },
  { href: "/workout", label: "Active Workout", icon: Dumbbell },
  { href: "/workout/cardio", label: "Cardio · Watch", icon: Watch },
  { href: "/progress", label: "Progress", icon: Activity },
  { href: "/profile", label: "Profile & MCP", icon: User },
];

const MOBILE_NAV = [
  { href: "/workout", label: "Workout", icon: Dumbbell },
  { href: "/plan", label: "Plan", icon: Calendar },
  { href: "/progress", label: "Progress", icon: Activity },
  { href: "/profile", label: "Profile", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [online, setOnline] = useState(true);
  const [queuedCount, setQueuedCount] = useState(0);

  useEffect(() => {
    setOnline(navigator.onLine);
    setQueuedCount(readOfflineQueue().length);

    const handleOnline = async () => {
      setOnline(true);
      const res = await flushOfflineQueue();
      setQueuedCount(res.remaining);
    };
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (pathname === "/signin" || pathname.startsWith("/oauth/")) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-surface">
      {/* Desktop Left Navigation Rail (240px per DESIGN.md) */}
      <aside className="hidden md:flex md:w-[240px] md:flex-col md:fixed md:inset-y-0 bg-surface-card border-r border-outline-variant px-4 py-6">
        <div className="flex items-center gap-2.5 px-2 mb-6">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-on-primary">
            <Dumbbell className="w-4 h-4" />
          </div>
          <div>
            <div className="font-display font-bold text-[17px] leading-tight tracking-tight text-on-surface">
              Fitness Center
            </div>
            <div className="text-[11px] font-medium text-on-surface-variant">
              Agentic Coach · MCP
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {DESKTOP_NAV.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/workout" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary-tint text-primary font-semibold"
                    : "text-secondary hover:bg-surface-low hover:text-on-surface"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2 pt-4 border-t border-outline-variant">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-success-container/70 text-on-success-container text-xs font-medium">
            <ShieldCheck className="w-4 h-4 text-success shrink-0" />
            <span>BP-Safe Guardrails On</span>
          </div>
          <div className="flex items-center justify-between px-3 py-1.5 text-xs text-secondary">
            <span className="flex items-center gap-1.5">
              {online ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-success" />
                  <span>Synced</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-warning" />
                  <span>Offline Queue ({queuedCount})</span>
                </>
              )}
            </span>
            <Link href="/signin" className="text-tertiary hover:underline">
              Account
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 md:pl-[240px] pb-24 md:pb-10">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-4 md:py-6">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-card/95 backdrop-blur border-t border-outline-variant px-2 py-2 shadow-[0_-4px_16px_rgba(11,28,48,0.06)]">
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {MOBILE_NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  active ? "text-primary bg-primary-tint/70" : "text-secondary"
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
