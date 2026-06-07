import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db, productsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  CreateProductBody,
  ListProductsQueryParams,
  UpdateProductBody,
  GetProductParams,
  UpdateProductParams,
  DeleteProductParams,
  UploadToNoonParams,
  DuplicateProductParams,
} from "@workspace/api-zod";
import { getOrCreateUser } from "./users";
import { formatProduct, PLAN_LIMITS } from "./dashboard";

const router = Router();

router.get("/", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);

  const params = ListProductsQueryParams.safeParse(req.query);
  const page = params.success ? (params.data.page ?? 1) : 1;
  const limit = params.success ? (params.data.limit ?? 20) : 20;
  const statusFilter = params.success ? params.data.status : undefined;

  const all = await db.query.productsTable.findMany({
    where: eq(productsTable.userId, user.id),
    orderBy: (p, { desc }) => [desc(p.updatedAt)],
  });

  const filtered = statusFilter ? all.filter(p => p.status === statusFilter) : all;
  const total = filtered.length;
  const paginated = filtered.slice((page - 1) * limit, page * limit);

  res.json({ products: paginated.map(formatProduct), total, page, limit });
});

router.post("/", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);

  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const [product] = await db
    .insert(productsTable)
    .values({
      userId: user.id,
      name: parsed.data.name,
      brandName: parsed.data.brandName ?? null,
      category: parsed.data.category ?? null,
      price: parsed.data.price != null ? String(parsed.data.price) : null,
      quantity: parsed.data.quantity ?? null,
      sku: parsed.data.sku ?? null,
      condition: (parsed.data.condition as "new" | "used" | "refurbished") ?? "new",
      features: parsed.data.features ?? null,
      specifications: parsed.data.specifications ?? null,
      imageUrls: parsed.data.imageUrls ?? [],
    })
    .returning();

  res.status(201).json(formatProduct(product!));
});

router.get("/:id", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);

  const params = GetProductParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const product = await db.query.productsTable.findFirst({
    where: and(eq(productsTable.id, params.data.id), eq(productsTable.userId, user.id)),
  });

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(formatProduct(product));
});

router.patch("/:id", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);

  const idParsed = UpdateProductParams.safeParse({ id: Number(req.params.id) });
  if (!idParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const bodyParsed = UpdateProductBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const existing = await db.query.productsTable.findFirst({
    where: and(eq(productsTable.id, idParsed.data.id), eq(productsTable.userId, user.id)),
  });
  if (!existing) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const updates: Record<string, unknown> = {};
  const body = bodyParsed.data;
  if (body.name !== undefined) updates.name = body.name;
  if (body.brandName !== undefined) updates.brandName = body.brandName;
  if (body.category !== undefined) updates.category = body.category;
  if (body.price !== undefined) updates.price = String(body.price);
  if (body.quantity !== undefined) updates.quantity = body.quantity;
  if (body.sku !== undefined) updates.sku = body.sku;
  if (body.condition !== undefined) updates.condition = body.condition;
  if (body.features !== undefined) updates.features = body.features;
  if (body.specifications !== undefined) updates.specifications = body.specifications;
  if (body.imageUrls !== undefined) updates.imageUrls = body.imageUrls;
  if (body.titleEn !== undefined) updates.titleEn = body.titleEn;
  if (body.descriptionEn !== undefined) updates.descriptionEn = body.descriptionEn;
  if (body.bulletPointsEn !== undefined) updates.bulletPointsEn = body.bulletPointsEn;
  if (body.keywordsEn !== undefined) updates.keywordsEn = body.keywordsEn;
  if (body.titleAr !== undefined) updates.titleAr = body.titleAr;
  if (body.descriptionAr !== undefined) updates.descriptionAr = body.descriptionAr;
  if (body.bulletPointsAr !== undefined) updates.bulletPointsAr = body.bulletPointsAr;
  if (body.keywordsAr !== undefined) updates.keywordsAr = body.keywordsAr;
  if (body.seoScore !== undefined) updates.seoScore = body.seoScore;
  if (body.status !== undefined) updates.status = body.status;

  const [updated] = await db
    .update(productsTable)
    .set(updates)
    .where(and(eq(productsTable.id, idParsed.data.id), eq(productsTable.userId, user.id)))
    .returning();

  res.json(formatProduct(updated!));
});

router.delete("/:id", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);

  const params = DeleteProductParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const existing = await db.query.productsTable.findFirst({
    where: and(eq(productsTable.id, params.data.id), eq(productsTable.userId, user.id)),
  });
  if (!existing) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  await db.delete(productsTable).where(and(eq(productsTable.id, params.data.id), eq(productsTable.userId, user.id)));
  res.status(204).send();
});

router.post("/:id/upload", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);

  const params = UploadToNoonParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const limits = PLAN_LIMITS[user.subscriptionPlan];
  if (user.dailyUploadsUsed >= limits.uploads) {
    res.status(429).json({ error: "Daily upload limit reached. Please upgrade your plan." });
    return;
  }

  const product = await db.query.productsTable.findFirst({
    where: and(eq(productsTable.id, params.data.id), eq(productsTable.userId, user.id)),
  });
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  if (!product.titleEn) {
    res.status(400).json({ error: "Generate a listing before uploading" });
    return;
  }

  // Simulate Noon API upload — in production this would call the real Noon Seller API
  const noonProductId = `NOON-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  const { db: dbModule, usersTable: ut } = await import("@workspace/db");
  const { eq: eqFn } = await import("drizzle-orm");

  await db
    .update(productsTable)
    .set({ status: "submitted", noonProductId, uploadedAt: new Date() })
    .where(eq(productsTable.id, product.id));

  await dbModule
    .update(ut)
    .set({ dailyUploadsUsed: user.dailyUploadsUsed + 1 })
    .where(eqFn(ut.id, user.id));

  res.json({ success: true, noonProductId, message: "Product submitted to Noon successfully" });
});

router.post("/:id/duplicate", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);

  const params = DuplicateProductParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const product = await db.query.productsTable.findFirst({
    where: and(eq(productsTable.id, params.data.id), eq(productsTable.userId, user.id)),
  });
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const [duped] = await db
    .insert(productsTable)
    .values({
      userId: user.id,
      name: `${product.name} (Copy)`,
      brandName: product.brandName,
      category: product.category,
      price: product.price,
      quantity: product.quantity,
      sku: product.sku ? `${product.sku}-copy` : null,
      condition: product.condition,
      features: product.features,
      specifications: product.specifications,
      imageUrls: product.imageUrls,
      titleEn: product.titleEn,
      descriptionEn: product.descriptionEn,
      bulletPointsEn: product.bulletPointsEn,
      keywordsEn: product.keywordsEn,
      titleAr: product.titleAr,
      descriptionAr: product.descriptionAr,
      bulletPointsAr: product.bulletPointsAr,
      keywordsAr: product.keywordsAr,
      seoScore: product.seoScore,
      status: "draft",
    })
    .returning();

  res.status(201).json(formatProduct(duped!));
});

export default router;
