import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db, usersTable, noonStoresTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { ConnectNoonStoreBody } from "@workspace/api-zod";
import { getOrCreateUser } from "./users";

const router = Router();

function maskApiKey(key: string): string {
  if (key.length <= 8) return "****";
  return key.slice(0, 4) + "****" + key.slice(-4);
}

function formatStore(store: typeof noonStoresTable.$inferSelect) {
  return {
    id: store.id,
    storeName: store.storeName,
    apiKey: maskApiKey(store.apiKey),
    isVerified: store.isVerified,
    connectedAt: store.connectedAt.toISOString(),
  };
}

router.get("/", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);
  const store = await db.query.noonStoresTable.findFirst({
    where: eq(noonStoresTable.userId, user.id),
  });
  if (!store) {
    res.status(404).json({ error: "No store connected" });
    return;
  }
  res.json(formatStore(store));
});

router.post("/", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);
  const parsed = ConnectNoonStoreBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const existing = await db.query.noonStoresTable.findFirst({
    where: eq(noonStoresTable.userId, user.id),
  });
  let store;
  if (existing) {
    [store] = await db
      .update(noonStoresTable)
      .set({ apiKey: parsed.data.apiKey, storeName: parsed.data.storeName ?? null, isVerified: false })
      .where(eq(noonStoresTable.id, existing.id))
      .returning();
  } else {
    [store] = await db
      .insert(noonStoresTable)
      .values({ userId: user.id, apiKey: parsed.data.apiKey, storeName: parsed.data.storeName ?? null })
      .returning();
  }
  res.status(201).json(formatStore(store!));
});

router.delete("/", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);
  await db.delete(noonStoresTable).where(eq(noonStoresTable.userId, user.id));
  res.status(204).send();
});

router.post("/verify", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);
  const store = await db.query.noonStoresTable.findFirst({
    where: eq(noonStoresTable.userId, user.id),
  });
  if (!store) {
    res.status(404).json({ error: "No store connected" });
    return;
  }
  // Simulate Noon API verification (real integration would call Noon API)
  const verified = store.apiKey.length >= 8;
  await db
    .update(noonStoresTable)
    .set({ isVerified: verified })
    .where(eq(noonStoresTable.id, store.id));
  res.json({
    verified,
    message: verified
      ? "Noon store connected successfully"
      : "Invalid API key — please check your Noon seller credentials",
  });
});

export default router;
