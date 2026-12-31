import crypto from "crypto";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { eq, and, isNull } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { allowedEmails, apiTokens, users, userProfiles, safetyGuardrails } from "@/db/schema";

function getEnvEmailSet(envKey: string): Set<string> {
  return new Set(
    (process.env[envKey] ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export async function isEmailAllowed(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  const admins = getEnvEmailSet("ADMIN_EMAILS");
  const allowed = getEnvEmailSet("ALLOWED_EMAILS");
  if (admins.has(normalized) || allowed.has(normalized)) return true;

  if (!isDatabaseConfigured()) return process.env.ENABLE_DEMO_AUTH === "true";

  try {
    const db = getDb();
    const rows = await db
      .select({ email: allowedEmails.email })
      .from(allowedEmails)
      .where(eq(allowedEmails.email, normalized))
      .limit(1);
    return rows.length > 0;
  } catch {
    return false;
  }
}

export function hashApiToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateApiToken(prefix: "fc_mcp_" | "fc_ah_"): {
  rawToken: string;
  tokenHash: string;
  tokenPrefix: string;
} {
  const random = crypto.randomBytes(24).toString("base64url");
  const rawToken = `${prefix}${random}`;
  return {
    rawToken,
    tokenHash: hashApiToken(rawToken),
    tokenPrefix: rawToken.slice(0, 12),
  };
}

export async function authenticateBearerToken(
  authHeader: string | null,
  scope: "mcp" | "apple_health"
): Promise<{ userId: string; email: string } | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    if (process.env.ENABLE_DEMO_AUTH === "true" && !isDatabaseConfigured()) {
      return { userId: "demo-user", email: "you@example.com" };
    }
    return null;
  }

  const rawToken = authHeader.slice("Bearer ".length).trim();
  if (!rawToken) return null;

  if (!isDatabaseConfigured()) {
    if (process.env.ENABLE_DEMO_AUTH === "true") {
      return { userId: "demo-user", email: "you@example.com" };
    }
    return null;
  }

  const tokenHash = hashApiToken(rawToken);
  const db = getDb();
  const rows = await db
    .select({
      tokenId: apiTokens.id,
      userId: users.id,
      email: users.email,
    })
    .from(apiTokens)
    .innerJoin(users, eq(apiTokens.userId, users.id))
    .where(
      and(
        eq(apiTokens.tokenHash, tokenHash),
        eq(apiTokens.scope, scope),
        isNull(apiTokens.revokedAt)
      )
    )
    .limit(1);

  if (rows.length === 0) return null;

  await db
    .update(apiTokens)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiTokens.id, rows[0].tokenId));

  return { userId: rows[0].userId, email: rows[0].email };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID ?? "",
      clientSecret: process.env.AUTH_GOOGLE_SECRET ?? "",
    }),
  ],
  pages: {
    signIn: "/signin",
  },
  callbacks: {
    async signIn({ user }) {
      if (!user.email) return false;
      const ok = await isEmailAllowed(user.email);
      if (!ok) return false;

      if (isDatabaseConfigured()) {
        try {
          const db = getDb();
          const normalized = user.email.toLowerCase();
          const isAdmin = getEnvEmailSet("ADMIN_EMAILS").has(normalized);
          const existing = await db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, normalized))
            .limit(1);

          if (existing.length === 0) {
            const [created] = await db
              .insert(users)
              .values({
                email: normalized,
                name: user.name ?? normalized.split("@")[0],
                image: user.image,
                role: isAdmin ? "admin" : "member",
              })
              .returning({ id: users.id });

            if (created) {
              await db.insert(userProfiles).values({ userId: created.id }).onConflictDoNothing();
              await db.insert(safetyGuardrails).values({ userId: created.id }).onConflictDoNothing();
            }
          }
        } catch {
          // Allow sign-in even if profile bootstrap runs later
        }
      }
      return true;
    },
  },
});
