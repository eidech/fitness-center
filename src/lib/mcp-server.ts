import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { aiProposals, cardioSessions, healthMetrics, workouts } from "@/db/schema";
import { loadUserProfileAndGuardrails } from "./current-user";
import { DEMO_PROGRESS, DEMO_AI_PROPOSAL } from "./demo-data";
import { validateProposedWorkout, type ProposedWorkout } from "./guardrails";
import { generateQuickPlan } from "./quick-plan";

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

const MCP_TOOLS = [
  {
    name: "get_user_profile_and_guardrails",
    description:
      "Read the user's primary training goal, equipment inventory, medical/injury notes, and hard-enforced cardiovascular safety guardrails (max RPE, min rep floor, min rest, cardio HR cap, excluded modalities).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_weekly_volume_and_readiness",
    description:
      "Read weekly working sets per muscle group, consistency streak, guardrail compliance rate, and Apple Watch heart-health readiness (resting HR, HRV, Zone 2 percentage).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_workout_history",
    description:
      "Read recent strength and Apple Watch-synced cardio sessions including plain-English effort and heart-rate summaries.",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "number", description: "Max sessions to return (default 10)" },
      },
    },
  },
  {
    name: "generate_quick_plan",
    description:
      "Generate a safety-verified, time-budgeted workout for a given duration in 15-minute increments.",
    inputSchema: {
      type: "object",
      properties: {
        durationMinutes: {
          type: "number",
          description: "Available time (15-90, 15-min increments)",
        },
        focus: { type: "string", enum: ["auto", "upper", "lower", "cardio"] },
        readiness: { type: "string", enum: ["fresh", "normal", "low"] },
      },
      required: ["durationMinutes"],
    },
  },
  {
    name: "propose_plan_update",
    description:
      "Submit a proposed workout or progression update to the user's AI Proposals approval queue. Every proposal is checked by the deterministic Safety Guardrail Engine before acceptance.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        rationale: { type: "string" },
        diffs: {
          type: "array",
          items: {
            type: "object",
            properties: {
              exercise: { type: "string" },
              before: { type: "string" },
              after: { type: "string" },
            },
          },
        },
        workout: {
          type: "object",
          description: "ProposedWorkout object with exercises and optional cardioFinisher",
        },
      },
      required: ["title", "rationale", "workout"],
    },
  },
];

export async function handleMcpJsonRpc(
  body: JsonRpcRequest,
  userContext: { userId: string; email: string }
): Promise<Record<string, unknown>> {
  const id = body.id ?? null;

  if (body.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: { tools: {} },
        serverInfo: { name: "fitness-center-mcp", version: "0.2.0" },
      },
    };
  }

  if (body.method === "notifications/initialized") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (body.method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: { tools: MCP_TOOLS },
    };
  }

  if (body.method === "tools/call") {
    const toolName = String(body.params?.name ?? "");
    const args = (body.params?.arguments ?? {}) as Record<string, unknown>;
    const profile = await loadUserProfileAndGuardrails(userContext.userId);
    const hasLiveDb = isDatabaseConfigured() && userContext.userId !== "demo-user";

    switch (toolName) {
      case "get_user_profile_and_guardrails": {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({ user: userContext.email, ...profile }, null, 2),
              },
            ],
          },
        };
      }

      case "get_weekly_volume_and_readiness": {
        let latestHealth = null;
        if (hasLiveDb) {
          const db = getDb();
          const rows = await db
            .select()
            .from(healthMetrics)
            .where(eq(healthMetrics.userId, userContext.userId))
            .orderBy(desc(healthMetrics.syncedAt))
            .limit(7);
          latestHealth = rows;
        }

        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    kpis: DEMO_PROGRESS.kpis,
                    muscleVolume: DEMO_PROGRESS.muscleVolume,
                    recentHealthMetrics: latestHealth,
                  },
                  null,
                  2
                ),
              },
            ],
          },
        };
      }

      case "get_workout_history": {
        const limit = typeof args.limit === "number" ? args.limit : 10;
        if (hasLiveDb) {
          const db = getDb();
          const recentWorkouts = await db
            .select()
            .from(workouts)
            .where(eq(workouts.userId, userContext.userId))
            .orderBy(desc(workouts.createdAt))
            .limit(limit);
          const recentCardio = await db
            .select()
            .from(cardioSessions)
            .where(eq(cardioSessions.userId, userContext.userId))
            .orderBy(desc(cardioSessions.recordedAt))
            .limit(limit);

          return {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify({ recentWorkouts, recentCardio }, null, 2),
                },
              ],
            },
          };
        }

        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    sessions: DEMO_PROGRESS.recentSessions.slice(0, limit),
                    pendingProposal: DEMO_AI_PROPOSAL,
                  },
                  null,
                  2
                ),
              },
            ],
          },
        };
      }

      case "generate_quick_plan": {
        const durationMinutes = Number(args.durationMinutes ?? 45);
        const focus = (args.focus as "auto" | "upper" | "lower" | "cardio") ?? "auto";
        const readiness = (args.readiness as "fresh" | "normal" | "low") ?? "normal";

        const result = await generateQuickPlan({
          durationMinutes,
          focus,
          readiness,
          primaryGoal: profile.primaryGoal,
          equipment: profile.equipment,
          medicalNotes: profile.medicalNotes,
          guardrails: profile.guardrails,
        });

        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
          },
        };
      }

      case "propose_plan_update": {
        const workout = args.workout as ProposedWorkout | undefined;
        if (!workout || !Array.isArray(workout.exercises)) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [
                {
                  type: "text",
                  text: "Invalid workout payload: exercises array is required.",
                },
              ],
            },
          };
        }

        const validation = validateProposedWorkout(workout, profile.guardrails);
        if (!validation.passed) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      status: "rejected_by_safety_guardrails",
                      violations: validation.violations,
                      hint: "Revise the workout to obey the user's hard safety guardrails and resubmit.",
                    },
                    null,
                    2
                  ),
                },
              ],
            },
          };
        }

        let proposalId = `prop-${Date.now()}`;
        if (hasLiveDb) {
          const db = getDb();
          const [inserted] = await db
            .insert(aiProposals)
            .values({
              userId: userContext.userId,
              status: "pending",
              title: String(args.title ?? workout.title),
              rationale: String(args.rationale ?? workout.rationale ?? ""),
              diffs: Array.isArray(args.diffs)
                ? (args.diffs as Array<{ exercise: string; before: string; after: string }>)
                : [],
              proposedWorkoutPayload: workout as unknown as Record<string, unknown>,
              safetyVerified: true,
              safetyChecks: validation.checks,
            })
            .returning({ id: aiProposals.id });
          if (inserted) proposalId = inserted.id;
        }

        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    status: "queued_for_user_approval",
                    proposalId,
                    safetyVerified: true,
                    checks: validation.checks,
                    title: args.title,
                    rationale: args.rationale,
                  },
                  null,
                  2
                ),
              },
            ],
          },
        };
      }

      default:
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Unknown tool: ${toolName}` },
        };
    }
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${body.method}` },
  };
}
