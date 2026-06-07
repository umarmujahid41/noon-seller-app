import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateMeBody } from "@workspace/api-zod";

const router = Router();

async function getOrCreateUser(clerkId: string, email: string) {
  let user = await db.query.usersTable.findFirst({
    where: eq(usersTable.clerkId, clerkId),
  });
  if (!user) {
    const today = new Date().toISOString().split("T")[0];
    [user] = await db
      .insert(usersTable)
      .values({ clerkId, email, lastResetDate: today })
      .returning();
  } else {
    const today = new Date().toISOString().split("T")[0];
    if (user.lastResetDate !== today) {
      [user] = await db
        .update(usersTable)
        .set({ dailyGenerationsUsed: 0, dailyUploadsUsed: 0, lastResetDate: today })
        .where(eq(usersTable.id, user.id))
        .returning();
    }
  }
  return user!;
}

export { getOrCreateUser };

router.get("/me", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);
  res.json({
    id: user.id,
    clerkId: user.clerkId,
    email: user.email,
    name: user.name,
    role: user.role,
    subscriptionPlan: user.subscriptionPlan,
    dailyGenerationsUsed: user.dailyGenerationsUsed,
    dailyUploadsUsed: user.dailyUploadsUsed,
    createdAt: user.createdAt.toISOString(),
  });
});

router.patch("/me", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const existing = await getOrCreateUser(userId!, email);
  const parsed = UpdateMeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const [updated] = await db
    .update(usersTable)
    .set(parsed.data)
    .where(eq(usersTable.id, existing.id))
    .returning();
  res.json({
    id: updated!.id,
    clerkId: updated!.clerkId,
    email: updated!.email,
    name: updated!.name,
    role: updated!.role,
    subscriptionPlan: updated!.subscriptionPlan,
    dailyGenerationsUsed: updated!.dailyGenerationsUsed,
    dailyUploadsUsed: updated!.dailyUploadsUsed,
    createdAt: updated!.createdAt.toISOString(),
  });
});

export default router;
