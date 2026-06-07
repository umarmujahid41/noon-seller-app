import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db, productsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { GenerateListingBody } from "@workspace/api-zod";
import { getOrCreateUser } from "./users";
import { formatProduct, PLAN_LIMITS } from "./dashboard";
import OpenAI from "openai";

const router = Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

router.post("/generate", requireAuth(), async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  const email = (sessionClaims?.email as string) ?? "";
  const user = await getOrCreateUser(userId!, email);

  const limits = PLAN_LIMITS[user.subscriptionPlan];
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
  "descriptionAr": "وصف تفصيلي للمنتج باللغة العربية (200-500 كلمة)",
  "bulletPointsAr": "5 نقاط بالعربية مفصولة بسطر جديد، كل نقطة تبدأ بـ •",
  "keywordsAr": "10-15 كلمة مفتاحية بالعربية، مفصولة بفواصل",
  "seoScore": <number between 60 and 98 representing the listing's SEO quality>
}

Important:
- Make the English title compelling and keyword-rich
- Make the Arabic content authentic, not just translated — adapt for Arabic-speaking Noon shoppers
- SEO keywords should be what shoppers actually search for
- Return ONLY the JSON object, no extra text`;

  let generated: {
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

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_completion_tokens: 4096,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("Empty response from AI");
    generated = JSON.parse(content);
  } catch {
    // Fallback listing when AI is unavailable
    generated = {
      titleEn: `${brandName ? brandName + " " : ""}${name} - ${condition === "new" ? "Brand New" : condition} ${category || "Product"}`,
      descriptionEn: `Introducing the ${name}${brandName ? " by " + brandName : ""}. This ${condition} ${category || "product"} offers exceptional quality and value. ${features || ""} ${specifications || ""}`.trim(),
      bulletPointsEn: `• High-quality ${name}\n• ${condition === "new" ? "Brand new condition" : condition + " condition"}\n• ${category || "Premium product"}\n• ${features ? features.split(".")[0] : "Excellent value"}\n• Fast shipping available`,
      keywordsEn: `${name}, ${brandName || ""}, ${category || ""}, buy ${name}, ${name} price, ${name} online`.replace(/, ,/g, ","),
      titleAr: `${brandName ? brandName + " " : ""}${name} - ${category || "منتج"} عالي الجودة`,
      descriptionAr: `نقدم لكم ${name}${brandName ? " من " + brandName : ""}. هذا المنتج ${condition === "new" ? "جديد تماماً" : condition} يوفر جودة استثنائية وقيمة ممتازة.`,
      bulletPointsAr: `• ${name} عالي الجودة\n• حالة ${condition === "new" ? "جديدة تماماً" : condition}\n• ${category || "منتج مميز"}\n• سعر منافس\n• شحن سريع متاح`,
      keywordsAr: `${name}, ${brandName || ""}, ${category || ""}, شراء ${name}, سعر ${name}`.replace(/, ,/g, ","),
      seoScore: 72,
    };
  }

  // Increment daily generations used
  await db.update(usersTable).set({ dailyGenerationsUsed: user.dailyGenerationsUsed + 1 }).where(eq(usersTable.id, user.id));

  // If productId provided, save the generated listing to the product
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

export default router;
