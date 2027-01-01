export interface ParsedCardioWorkout {
  title: string;
  mode: "steady_state" | "intervals";
  durationSeconds: number;
  distanceMiles?: number;
  avgHrBpm?: number;
  maxHrBpm?: number;
  zone1Min: number;
  zone2Min: number;
  zone3Min: number;
  zone4PlusMin: number;
  recordedAt: Date;
  notes?: string;
}

export interface ParsedHealthMetric {
  date: string; // YYYY-MM-DD
  restingHrBpm?: number;
  hrvMs?: number;
  activeCalories?: number;
}

export interface ParsedAppleHealthPayload {
  workouts: ParsedCardioWorkout[];
  metrics: ParsedHealthMetric[];
}

function asNumber(val: unknown): number | undefined {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  if (val && typeof val === "object" && "qty" in val) {
    return asNumber((val as { qty: unknown }).qty);
  }
  return undefined;
}

function parseDateSafe(val: unknown): Date {
  if (typeof val === "string" && val.trim()) {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

function extractDistanceMiles(raw: unknown): number | undefined {
  if (raw == null) return undefined;
  if (typeof raw === "object" && "qty" in raw) {
    const obj = raw as { qty: unknown; units?: string };
    const qty = asNumber(obj.qty);
    if (qty == null) return undefined;
    const units = (obj.units ?? "mi").toLowerCase();
    if (units === "km" || units === "kilometers") return Number((qty * 0.621371).toFixed(2));
    if (units === "m" || units === "meters") return Number((qty / 1609.344).toFixed(2));
    return Number(qty.toFixed(2));
  }
  const n = asNumber(raw);
  return n != null ? Number(n.toFixed(2)) : undefined;
}

function computeZonesFromSamples(
  samples: Array<Record<string, unknown>>,
  durationSeconds: number,
  hrCapBpm: number
): {
  avgHrBpm?: number;
  maxHrBpm?: number;
  zone1Min: number;
  zone2Min: number;
  zone3Min: number;
  zone4PlusMin: number;
} {
  const values: number[] = [];
  let maxVal = 0;

  for (const s of samples) {
    const v = asNumber(s.Avg ?? s.avg ?? s.qty ?? s.value);
    const mx = asNumber(s.Max ?? s.max ?? v);
    if (v != null && v > 0) values.push(v);
    if (mx != null && mx > maxVal) maxVal = mx;
  }

  if (values.length === 0) {
    return { zone1Min: 0, zone2Min: 0, zone3Min: 0, zone4PlusMin: 0 };
  }

  const avgHrBpm = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const maxHrBpm = Math.round(Math.max(maxVal, ...values));

  const z1Cutoff = hrCapBpm - 22;
  const z2Cutoff = hrCapBpm - 8;
  const z3Cutoff = hrCapBpm;

  let c1 = 0;
  let c2 = 0;
  let c3 = 0;
  let c4 = 0;
  for (const v of values) {
    if (v < z1Cutoff) c1++;
    else if (v <= z2Cutoff) c2++;
    else if (v <= z3Cutoff) c3++;
    else c4++;
  }

  const totalMin = durationSeconds / 60;
  const n = values.length;
  return {
    avgHrBpm,
    maxHrBpm,
    zone1Min: Number(((c1 / n) * totalMin).toFixed(1)),
    zone2Min: Number(((c2 / n) * totalMin).toFixed(1)),
    zone3Min: Number(((c3 / n) * totalMin).toFixed(1)),
    zone4PlusMin: Number(((c4 / n) * totalMin).toFixed(1)),
  };
}

/**
 * Parses both Health Auto Export REST API JSON (nested `data.workouts` & `data.metrics`)
 * and flat JSON payloads (e.g., iOS Shortcuts or curl tests).
 */
export function parseAppleHealthPayload(
  raw: unknown,
  hrCapBpm = 142
): ParsedAppleHealthPayload {
  if (!raw || typeof raw !== "object") {
    throw new Error("Payload must be a JSON object");
  }

  const obj = raw as Record<string, unknown>;
  const workouts: ParsedCardioWorkout[] = [];
  const metricsByDate = new Map<string, ParsedHealthMetric>();

  const ensureMetric = (dateStr: string): ParsedHealthMetric => {
    let m = metricsByDate.get(dateStr);
    if (!m) {
      m = { date: dateStr };
      metricsByDate.set(dateStr, m);
    }
    return m;
  };

  // 1. Health Auto Export native nested format: { data: { workouts: [...], metrics: [...] } }
  const nested = obj.data && typeof obj.data === "object"
    ? (obj.data as Record<string, unknown>)
    : null;

  if (nested && (Array.isArray(nested.workouts) || Array.isArray(nested.metrics))) {
    if (Array.isArray(nested.workouts)) {
      for (const item of nested.workouts) {
        if (!item || typeof item !== "object") continue;
        const w = item as Record<string, unknown>;
        const durationSeconds = Math.round(asNumber(w.duration) ?? 0);
        if (durationSeconds <= 0) continue;

        const title = String(w.name ?? w.title ?? "Apple Watch Workout");
        const mode = title.toLowerCase().includes("interval") ? "intervals" : "steady_state";
        const distanceMiles = extractDistanceMiles(w.distance);
        const recordedAt = parseDateSafe(w.start ?? w.end ?? w.recordedAt);

        let avgHrBpm: number | undefined;
        let maxHrBpm: number | undefined;
        let zone1Min = 0;
        let zone2Min = 0;
        let zone3Min = 0;
        let zone4PlusMin = 0;

        if (Array.isArray(w.heartRateData) && w.heartRateData.length > 0) {
          const z = computeZonesFromSamples(
            w.heartRateData as Array<Record<string, unknown>>,
            durationSeconds,
            hrCapBpm
          );
          avgHrBpm = z.avgHrBpm;
          maxHrBpm = z.maxHrBpm;
          zone1Min = z.zone1Min;
          zone2Min = z.zone2Min;
          zone3Min = z.zone3Min;
          zone4PlusMin = z.zone4PlusMin;
        }

        if (w.heartRate && typeof w.heartRate === "object") {
          const hr = w.heartRate as Record<string, unknown>;
          avgHrBpm = avgHrBpm ?? asNumber(hr.avg);
          maxHrBpm = maxHrBpm ?? asNumber(hr.max);
        }

        workouts.push({
          title,
          mode,
          durationSeconds,
          distanceMiles,
          avgHrBpm: avgHrBpm != null ? Math.round(avgHrBpm) : undefined,
          maxHrBpm: maxHrBpm != null ? Math.round(maxHrBpm) : undefined,
          zone1Min,
          zone2Min,
          zone3Min,
          zone4PlusMin,
          recordedAt,
        });
      }
    }

    if (Array.isArray(nested.metrics)) {
      for (const item of nested.metrics) {
        if (!item || typeof item !== "object") continue;
        const m = item as Record<string, unknown>;
        const name = String(m.name ?? "").toLowerCase();
        const points = Array.isArray(m.data) ? (m.data as Array<Record<string, unknown>>) : [];
        if (points.length === 0) continue;

        const latest = points[points.length - 1];
        const qty = asNumber(latest.qty ?? latest.Avg ?? latest.value);
        if (qty == null) continue;
        const dateStr = parseDateSafe(latest.date).toISOString().slice(0, 10);
        const entry = ensureMetric(dateStr);

        if (name.includes("resting_heart_rate") || name.includes("resting heart rate")) {
          entry.restingHrBpm = Math.round(qty);
        } else if (name.includes("heart_rate_variability") || name.includes("variability") || name === "hrv") {
          entry.hrvMs = Math.round(qty);
        } else if (name.includes("active_energy") || name.includes("active energy")) {
          entry.activeCalories = Math.round(qty);
        }
      }
    }

    return { workouts, metrics: Array.from(metricsByDate.values()) };
  }

  // 2. Flat payload format (iOS Shortcuts / direct POST)
  const durationSeconds =
    asNumber(obj.durationSeconds) ??
    (asNumber(obj.durationMinutes) != null ? asNumber(obj.durationMinutes)! * 60 : undefined);

  if (durationSeconds && durationSeconds > 0) {
    workouts.push({
      title: String(obj.title ?? obj.name ?? "Apple Watch Cardio Session"),
      mode: obj.mode === "intervals" ? "intervals" : "steady_state",
      durationSeconds: Math.round(durationSeconds),
      distanceMiles: extractDistanceMiles(obj.distanceMiles ?? obj.distance),
      avgHrBpm: asNumber(obj.avgHrBpm) != null ? Math.round(asNumber(obj.avgHrBpm)!) : undefined,
      maxHrBpm: asNumber(obj.maxHrBpm) != null ? Math.round(asNumber(obj.maxHrBpm)!) : undefined,
      zone1Min: asNumber(obj.zone1Min) ?? 0,
      zone2Min: asNumber(obj.zone2Min) ?? 0,
      zone3Min: asNumber(obj.zone3Min) ?? 0,
      zone4PlusMin: asNumber(obj.zone4PlusMin) ?? 0,
      recordedAt: parseDateSafe(obj.recordedAt),
      notes: typeof obj.notes === "string" ? obj.notes : undefined,
    });
  }

  const restingHrBpm = asNumber(obj.restingHrBpm);
  const hrvMs = asNumber(obj.hrvMs);
  const activeCalories = asNumber(obj.activeCalories);
  if (restingHrBpm != null || hrvMs != null || activeCalories != null) {
    const today = new Date().toISOString().slice(0, 10);
    const entry = ensureMetric(today);
    if (restingHrBpm != null) entry.restingHrBpm = Math.round(restingHrBpm);
    if (hrvMs != null) entry.hrvMs = Math.round(hrvMs);
    if (activeCalories != null) entry.activeCalories = Math.round(activeCalories);
  }

  return { workouts, metrics: Array.from(metricsByDate.values()) };
}
