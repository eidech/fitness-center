"use client";

export interface OfflineWorkoutPayload {
  clientOfflineId: string;
  queuedAt: string;
  title: string;
  type: "strength" | "cardio" | "combo";
  durationMinutes: number;
  sets?: Array<{
    exerciseName: string;
    muscleGroup: string;
    setOrder: number;
    isWarmup: boolean;
    actualWeightLbs: number;
    actualReps: number;
    actualRpe: number;
    completed: boolean;
  }>;
  notes?: string;
}

const STORAGE_KEY = "fitness_center_offline_queue_v1";

export function readOfflineQueue(): OfflineWorkoutPayload[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OfflineWorkoutPayload[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineWorkout(payload: OfflineWorkoutPayload): void {
  if (typeof window === "undefined") return;
  const current = readOfflineQueue();
  const next = [...current.filter((item) => item.clientOfflineId !== payload.clientOfflineId), payload];
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export async function flushOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  const queue = readOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const remaining: OfflineWorkoutPayload[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const res = await fetch("/api/workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      if (res.ok) {
        synced += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
  return { synced, remaining: remaining.length };
}
