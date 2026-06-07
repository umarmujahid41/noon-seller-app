import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db, productsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { GenerateListingBody } from "@workspace/api-zod";
import { getOrCreateUser } from "./users";
import { PLAN_LIMITS } from "./dashboard";
import OpenAI from "openai";

const router = Router();

function getOpenAI() {
  if (!process.env.OPENAI_API_KEY) return null;
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

router.post("/generate", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);

  const plan = user.subscriptionPlan as keyof typeof PLAN_LIMITS;
  const limits = PLAN_LIMITS[plan];
  if (user.dailyGenerationsUsed >= limits.generations) {
    res.status(429).json({ error: "Daily generation limit reached. Please upgrade your plan." });
    return;
  }

  const parsed = GenerateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { name, brandName, category, features, specifications, condition, productId } = parsed.data;

  type GeneratedListing = {
    titleEn: string;
    descriptionEn: string;
    bulletPointsEn: string;
    keywordsEn: string;
    titleAr: string;
    descriptionAr: string;
    bulletPointsAr: string;
    keywordsAr: string;
    seoScore: number;
  };

  let generated: GeneratedListing;

  const openai = getOpenAI();
  if (openai) {
    const prompt = `You are a professional Noon marketplace listing copywriter. Generate a complete product listing for the following product in BOTH English and Arabic.

Product Details:
- Name: ${name}
- Brand: ${brandName || "Unknown"}
- Category: ${category || "General"}
- Condition: ${condition || "new"}
- Features: ${features || "Not specified"}
- Specifications: ${specifications || "Not specified"}

Generate the following in JSON format:
{
  "titleEn": "Professional product title in English (max 200 chars, SEO-optimized)",
  "descriptionEn": "Detailed product description in English (200-500 words)",
  "bulletPointsEn": "5 bullet points in English separated by newlines, each starting with •",
  "keywordsEn": "10-15 SEO keywords in English, comma-separated",
  "titleAr": "عنوان المنتج باللغة العربية (max 200 chars, SEO-optimized)",
  "descriptionAr": "وصف تفصيلي للمنتج باللغة العربية",
  "bulletPointsAr": "5 نقاط بالعربية مفصولة بسطر جديد، كل نقطة تبدأ بـ •",
  "keywordsAr": "10-15 كلمة مفتاحية بالعربية، مفصولة بفواصل",
  "seoScore": <number between 60 and 98>
}

Return ONLY the JSON object, no extra text.`;

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        max_completion_tokens: 4096,
      });
      const content = completion.choices[0]?.message?.content;
      if (!content) throw new Error("Empty response from AI");
      generated = JSON.parse(content) as GeneratedListing;
    } catch {
      generated = buildFallbackListing(name, brandName, category, features, condition);
    }
  } else {
    generated = buildFallbackListing(name, brandName, category, features, condition);
  }

  await db.update(usersTable)
    .set({ dailyGenerationsUsed: user.dailyGenerationsUsed + 1 })
    .where(eq(usersTable.id, user.id));

  if (productId) {
    const product = await db.query.productsTable.findFirst({
      where: and(eq(productsTable.id, productId), eq(productsTable.userId, user.id)),
    });
    if (product) {
      await db.update(productsTable).set({
        titleEn: generated.titleEn,
        descriptionEn: generated.descriptionEn,
        bulletPointsEn: generated.bulletPointsEn,
        keywordsEn: generated.keywordsEn,
        titleAr: generated.titleAr,
        descriptionAr: generated.descriptionAr,
        bulletPointsAr: generated.bulletPointsAr,
        keywordsAr: generated.keywordsAr,
        seoScore: generated.seoScore,
      }).where(eq(productsTable.id, productId));
    }
  }

  res.json(generated);
});

function buildFallbackListing(
  name: string,
  brandName?: string | null,
  category?: string | null,
  features?: string | null,
  condition?: string | null,
) {
  return {
    titleEn: `${brandName ? brandName + " " : ""}${name} - ${condition === "new" ? "Brand New" : condition ?? "New"} ${category || "Product"}`,
    descriptionEn: `Introducing the ${name}${brandName ? " by " + brandName : ""}. This ${condition ?? "new"} ${category || "product"} offers exceptional quality and value. ${features || ""}`.trim(),
    bulletPointsEn: `• High-quality ${name}\n• ${condition === "new" ? "Brand new condition" : (condition ?? "new") + " condition"}\n• ${category || "Premium product"}\n• ${features ? features.split(".")[0] : "Excellent value"}\n• Fast shipping available`,
    keywordsEn: [name, brandName, category, `buy ${name}`, `${name} price`].filter(Boolean).join(", "),
    titleAr: `${brandName ? brandName + " " : ""}${name} - ${category || "منتج"} عالي الجودة`,
    descriptionAr: `نقدم لكم ${name}${brandName ? " من " + brandName : ""}. هذا المنتج ${condition === "new" ? "جديد تماماً" : (condition ?? "جديد")} يوفر جودة استثنائية وقيمة ممتازة.`,
    bulletPointsAr: `• ${name} عالي الجودة\n• حالة ${condition === "new" ? "جديدة تماماً" : (condition ?? "جديد")}\n• ${category || "منتج مميز"}\n• سعر منافس\n• شحن سريع متاح`,
    keywordsAr: [name, brandName, category, `شراء ${name}`, `سعر ${name}`].filter(Boolean).join(", "),
    seoScore: 72,
  };
}

export default router;
