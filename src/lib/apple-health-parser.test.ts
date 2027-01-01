import { describe, it, expect } from "vitest";
import { parseAppleHealthPayload } from "./apple-health-parser";

describe("Apple Health / Health Auto Export Parser", () => {
  it("parses Health Auto Export nested workouts and metrics with km->mi conversion", () => {
    const payload = {
      data: {
        metrics: [
          {
            name: "resting_heart_rate",
            units: "count/min",
            data: [{ date: "2026-12-31 08:00:00 -0500", qty: 56 }],
          },
          {
            name: "heart_rate_variability",
            units: "ms",
            data: [{ date: "2026-12-31 08:00:00 -0500", qty: 58.4 }],
          },
        ],
        workouts: [
          {
            name: "Indoor Walk",
            start: "2026-12-31 10:00:00 -0500",
            duration: 1800,
            distance: { qty: 3.2187, units: "km" },
            heartRateData: [
              { date: "2026-12-31 10:05:00 -0500", Avg: 126, Max: 132 },
              { date: "2026-12-31 10:15:00 -0500", Avg: 132, Max: 138 },
              { date: "2026-12-31 10:25:00 -0500", Avg: 134, Max: 140 },
            ],
          },
        ],
      },
    };

    const parsed = parseAppleHealthPayload(payload, 142);
    expect(parsed.workouts).toHaveLength(1);
    expect(parsed.workouts[0].title).toBe("Indoor Walk");
    expect(parsed.workouts[0].distanceMiles).toBe(2);
    expect(parsed.workouts[0].avgHrBpm).toBe(131);
    expect(parsed.workouts[0].maxHrBpm).toBe(140);
    expect(parsed.workouts[0].zone2Min).toBeGreaterThan(0);

    expect(parsed.metrics).toHaveLength(1);
    expect(parsed.metrics[0].restingHrBpm).toBe(56);
    expect(parsed.metrics[0].hrvMs).toBe(58);
  });

  it("parses flat iOS Shortcut payloads with string numbers", () => {
    const parsed = parseAppleHealthPayload({
      title: "Morning Run",
      durationMinutes: "30",
      distanceMiles: "2.25",
      avgHrBpm: "130",
      maxHrBpm: "139",
      restingHrBpm: "55",
    });

    expect(parsed.workouts).toHaveLength(1);
    expect(parsed.workouts[0].durationSeconds).toBe(1800);
    expect(parsed.workouts[0].distanceMiles).toBe(2.25);
    expect(parsed.metrics[0].restingHrBpm).toBe(55);
  });
});
