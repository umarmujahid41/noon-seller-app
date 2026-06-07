import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db, usersTable, productsTable, noonStoresTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { getOrCreateUser } from "./users";

const router = Router();

const PLAN_LIMITS = {
  free: { generations: 3, uploads: 3 },
  starter: { generations: 50, uploads: 20 },
  pro: { generations: 999, uploads: 999 },
};

router.get("/stats", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);

  const [totalRow] = await db.select({ count: count() }).from(productsTable).where(eq(productsTable.userId, user.id));
  const [draftRow] = await db.select({ count: count() }).from(productsTable).where(eq(productsTable.userId, user.id));
  
  const allProducts = await db.query.productsTable.findMany({ where: eq(productsTable.userId, user.id) });
  const total = allProducts.length;
  const draft = allProducts.filter(p => p.status === "draft").length;
  const live = allProducts.filter(p => p.status === "live").length;
  const pending = allProducts.filter(p => p.status === "pending" || p.status === "submitted").length;
  const rejected = allProducts.filter(p => p.status === "rejected").length;

  const store = await db.query.noonStoresTable.findFirst({ where: eq(noonStoresTable.userId, user.id) });
  const limits = PLAN_LIMITS[user.subscriptionPlan];

  res.json({
    totalProducts: total,
    draftProducts: draft,
    liveProducts: live,
    pendingProducts: pending,
    rejectedProducts: rejected,
    dailyGenerationsUsed: user.dailyGenerationsUsed,
    dailyGenerationsLimit: limits.generations,
    dailyUploadsUsed: user.dailyUploadsUsed,
    dailyUploadsLimit: limits.uploads,
    subscriptionPlan: user.subscriptionPlan,
    storeConnected: !!store,
  });
});

router.get("/recent-uploads", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);

  const recent = await db.query.productsTable.findMany({
    where: eq(productsTable.userId, user.id),
    orderBy: (p, { desc }) => [desc(p.updatedAt)],
    limit: 10,
  });

  res.json(recent.map(formatProduct));
});

export function formatProduct(p: typeof productsTable.$inferSelect) {
  return {
    id: p.id,
    name: p.name,
    brandName: p.brandName,
    category: p.category,
    price: p.price ? Number(p.price) : null,
    quantity: p.quantity,
    sku: p.sku,
    condition: p.condition,
    features: p.features,
    specifications: p.specifications,
    imageUrls: (p.imageUrls as string[]) || [],
    titleEn: p.titleEn,
    descriptionEn: p.descriptionEn,
    bulletPointsEn: p.bulletPointsEn,
    keywordsEn: p.keywordsEn,
    titleAr: p.titleAr,
    descriptionAr: p.descriptionAr,
    bulletPointsAr: p.bulletPointsAr,
    keywordsAr: p.keywordsAr,
    seoScore: p.seoScore,
    status: p.status,
    noonProductId: p.noonProductId,
    uploadedAt: p.uploadedAt?.toISOString() ?? null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export { PLAN_LIMITS };
export default router;
