import {
  pgTable,
  text,
  integer,
  real,
  boolean,
  timestamp,
  jsonb,
  uuid,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  image: text("image"),
  role: text("role", { enum: ["admin", "member"] }).notNull().default("member"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const allowedEmails = pgTable("allowed_emails", {
  email: text("email").primaryKey(),
  invitedBy: text("invited_by"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const userProfiles = pgTable("user_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  primaryGoal: text("primary_goal", {
    enum: ["hypertrophy", "strength", "endurance", "longevity"],
  })
    .notNull()
    .default("hypertrophy"),
  secondaryFocus: text("secondary_focus").notNull().default("Zone 2 Aerobic Base"),
  weeklyTargetSessions: integer("weekly_target_sessions").notNull().default(4),
  effortDisplay: text("effort_display", { enum: ["plain_english", "rpe"] })
    .notNull()
    .default("plain_english"),
  equipment: jsonb("equipment")
    .$type<string[]>()
    .notNull()
    .default(["Barbell", "Squat Rack", "Dumbbells", "Pull-Up Bar", "Treadmill"]),
  medicalNotes: text("medical_notes").default(""),
  appleShortcutName: text("apple_shortcut_name").notNull().default("Sync Fitness Center"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const safetyGuardrails = pgTable("safety_guardrails", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(true),
  maxRpe: real("max_rpe").notNull().default(7.5),
  minRepFloor: integer("min_rep_floor").notNull().default(8),
  minRestSeconds: integer("min_rest_seconds").notNull().default(90),
  cardioMaxHrBpm: integer("cardio_max_hr_bpm").notNull().default(142),
  cardioTargetZones: text("cardio_target_zones").notNull().default("Zone 2-3"),
  excludedModalities: jsonb("excluded_modalities")
    .$type<string[]>()
    .notNull()
    .default(["heavy_isometrics", "valsalva_max_lifts"]),
  mandatoryWorkoutCue: text("mandatory_workout_cue")
    .notNull()
    .default("BP-Safe Guardrails Active · Exhale on effort · Keep 2+ reps in tank"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const apiTokens = pgTable("api_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  scope: text("scope", { enum: ["mcp", "apple_health"] }).notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  tokenPrefix: text("token_prefix").notNull(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const exercises = pgTable(
  "exercises",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    muscleGroup: text("muscle_group").notNull(),
    equipment: text("equipment").notNull(),
    modality: text("modality", {
      enum: ["compound", "isolation", "isometric", "cardio"],
    })
      .notNull()
      .default("compound"),
    valsalvaRisk: text("valsalva_risk", { enum: ["low", "moderate", "high"] })
      .notNull()
      .default("low"),
    isShared: boolean("is_shared").notNull().default(true),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    notes: text("notes"),
  },
  (t) => [uniqueIndex("exercises_name_shared_idx").on(t.name, t.isShared)]
);

export const mesocycles = pgTable("mesocycles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  goal: text("goal").notNull(),
  totalWeeks: integer("total_weeks").notNull().default(6),
  currentWeek: integer("current_week").notNull().default(1),
  isActive: boolean("is_active").notNull().default(true),
  startDate: timestamp("start_date", { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const workouts = pgTable("workouts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  mesocycleId: uuid("mesocycle_id").references(() => mesocycles.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  type: text("type", { enum: ["strength", "cardio", "combo"] })
    .notNull()
    .default("strength"),
  status: text("status", { enum: ["planned", "in_progress", "completed"] })
    .notNull()
    .default("planned"),
  scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  durationMinutes: integer("duration_minutes"),
  safetyVerified: boolean("safety_verified").notNull().default(true),
  safetyViolations: jsonb("safety_violations").$type<string[]>().default([]),
  notes: text("notes"),
  source: text("source", { enum: ["manual", "quick_plan", "mcp", "apple_health"] })
    .notNull()
    .default("manual"),
  clientOfflineId: text("client_offline_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const workoutSets = pgTable("workout_sets", {
  id: uuid("id").defaultRandom().primaryKey(),
  workoutId: uuid("workout_id")
    .notNull()
    .references(() => workouts.id, { onDelete: "cascade" }),
  exerciseId: uuid("exercise_id").references(() => exercises.id, {
    onDelete: "set null",
  }),
  exerciseName: text("exercise_name").notNull(),
  muscleGroup: text("muscle_group").notNull().default("Full Body"),
  setOrder: integer("set_order").notNull(),
  isWarmup: boolean("is_warmup").notNull().default(false),
  targetReps: integer("target_reps"),
  targetWeightLbs: real("target_weight_lbs"),
  targetRpe: real("target_rpe"),
  actualReps: integer("actual_reps"),
  actualWeightLbs: real("actual_weight_lbs"),
  actualRpe: real("actual_rpe"),
  restSeconds: integer("rest_seconds").notNull().default(90),
  completed: boolean("completed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export interface CardioSplit {
  label: string;
  pace: string;
  avgHrBpm?: number;
}

export const cardioSessions = pgTable("cardio_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  workoutId: uuid("workout_id").references(() => workouts.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  mode: text("mode", { enum: ["steady_state", "intervals"] })
    .notNull()
    .default("steady_state"),
  source: text("source", { enum: ["apple_health", "manual"] })
    .notNull()
    .default("apple_health"),
  durationSeconds: integer("duration_seconds").notNull(),
  distanceMiles: real("distance_miles"),
  avgPaceSecPerMi: integer("avg_pace_sec_per_mi"),
  avgHrBpm: integer("avg_hr_bpm"),
  maxHrBpm: integer("max_hr_bpm"),
  zone1Min: real("zone1_min").default(0),
  zone2Min: real("zone2_min").default(0),
  zone3Min: real("zone3_min").default(0),
  zone4PlusMin: real("zone4_plus_min").default(0),
  splits: jsonb("splits").$type<CardioSplit[]>().default([]),
  sessionRpe: real("session_rpe"),
  safetyPassed: boolean("safety_passed").notNull().default(true),
  notes: text("notes"),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull(),
  syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
});

export const healthMetrics = pgTable("health_metrics", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // YYYY-MM-DD
  restingHrBpm: integer("resting_hr_bpm"),
  hrvMs: integer("hrv_ms"),
  activeCalories: integer("active_calories"),
  sleepMinutes: integer("sleep_minutes"),
  source: text("source").notNull().default("apple_health"),
  syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
});

export interface ProposalDiffItem {
  exercise: string;
  before: string;
  after: string;
}

export const aiProposals = pgTable("ai_proposals", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  status: text("status", { enum: ["pending", "accepted", "tweaked", "rejected"] })
    .notNull()
    .default("pending"),
  title: text("title").notNull(),
  rationale: text("rationale").notNull(),
  diffs: jsonb("diffs").$type<ProposalDiffItem[]>().notNull().default([]),
  proposedWorkoutPayload: jsonb("proposed_workout_payload").$type<Record<string, unknown>>(),
  safetyVerified: boolean("safety_verified").notNull().default(true),
  safetyChecks: jsonb("safety_checks").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

export const oauthClients = pgTable("oauth_clients", {
  clientId: text("client_id").primaryKey(),
  clientName: text("client_name").notNull().default("MCP Client"),
  redirectUris: jsonb("redirect_uris").$type<string[]>().notNull(),
  tokenEndpointAuthMethod: text("token_endpoint_auth_method").notNull().default("none"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const oauthCodes = pgTable("oauth_codes", {
  codeHash: text("code_hash").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  clientId: text("client_id")
    .notNull()
    .references(() => oauthClients.clientId, { onDelete: "cascade" }),
  redirectUri: text("redirect_uri").notNull(),
  codeChallenge: text("code_challenge").notNull(),
  scope: text("scope").notNull().default("mcp"),
  resource: text("resource"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const oauthRefreshTokens = pgTable("oauth_refresh_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  clientId: text("client_id")
    .notNull()
    .references(() => oauthClients.clientId, { onDelete: "cascade" }),
  scope: text("scope").notNull().default("mcp"),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
