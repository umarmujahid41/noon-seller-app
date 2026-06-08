import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db, usersTable, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { ListAdminUsersQueryParams, UpdateAdminUserBody } from "@workspace/api-zod";
import { getOrCreateUser } from "./users";

const router = Router();

async function requireAdmin(req: any, res: any): Promise<boolean> {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);
  if (user.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return false;
  }
  return true;
}

router.get("/users", requireAuth(), async (req, res) => {
  if (!(await requireAdmin(req, res))) return;

  const params = ListAdminUsersQueryParams.safeParse(req.query);
  const page = params.success ? (params.data.page ?? 1) : 1;
  const limit = params.success ? (params.data.limit ?? 20) : 20;

  const all = await db.query.usersTable.findMany({
    orderBy: (u, { desc }) => [desc(u.createdAt)],
  });

  const total = all.length;
  const paginated = all.slice((page - 1) * limit, page * limit);

  res.json({
    users: paginated.map(u => ({
      id: u.id,
      clerkId: u.clerkId,
      email: u.email,
      name: u.name,
      role: u.role,
      subscriptionPlan: u.subscriptionPlan,
      dailyGenerationsUsed: u.dailyGenerationsUsed,
      dailyUploadsUsed: u.dailyUploadsUsed,
      createdAt: u.createdAt.toISOString(),
    })),
    total,
  });
});

router.patch("/users/:id", requireAuth(), async (req, res) => {
  if (!(await requireAdmin(req, res))) return;

  const id = parseInt(String(req.params.id));
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid user id" });
    return;
  }

  const parsed = UpdateAdminUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const updates: Partial<typeof usersTable.$inferInsert> = {};
  if (parsed.data.subscriptionPlan !== undefined) {
    updates.subscriptionPlan = parsed.data.subscriptionPlan;
  }
  if (parsed.data.role !== undefined) {
    updates.role = parsed.data.role;
  }

  const [updated] = await db.update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: updated.id,
    clerkId: updated.clerkId,
    email: updated.email,
    name: updated.name,
    role: updated.role,
    subscriptionPlan: updated.subscriptionPlan,
    dailyGenerationsUsed: updated.dailyGenerationsUsed,
    dailyUploadsUsed: updated.dailyUploadsUsed,
    createdAt: updated.createdAt.toISOString(),
  });
});

router.get("/stats", requireAuth(), async (req, res) => {
  if (!(await requireAdmin(req, res))) return;

  const allUsers = await db.query.usersTable.findMany();
  const allProducts = await db.query.productsTable.findMany();

  const freeUsers = allUsers.filter(u => u.subscriptionPlan === "free").length;
  const starterUsers = allUsers.filter(u => u.subscriptionPlan === "starter").length;
  const proUsers = allUsers.filter(u => u.subscriptionPlan === "pro").length;
  const totalUploads = allProducts.filter(p => p.noonProductId !== null).length;
  const liveProducts = allProducts.filter(p => p.status === "live").length;

  res.json({
    totalUsers: allUsers.length,
    freeUsers,
    starterUsers,
    proUsers,
    totalProducts: allProducts.length,
    totalUploads,
    liveProducts,
  });
});

export default router;
