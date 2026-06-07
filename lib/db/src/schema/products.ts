import { pgTable, text, serial, timestamp, integer, numeric, pgEnum, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const conditionEnum = pgEnum("condition", ["new", "used", "refurbished"]);
export const productStatusEnum = pgEnum("product_status", ["draft", "pending", "submitted", "live", "rejected"]);

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  brandName: text("brand_name"),
  category: text("category"),
  price: numeric("price", { precision: 10, scale: 2 }),
  quantity: integer("quantity"),
  sku: text("sku"),
  condition: conditionEnum("condition").notNull().default("new"),
  features: text("features"),
  specifications: text("specifications"),
  imageUrls: json("image_urls").$type<string[]>().notNull().default([]),
  titleEn: text("title_en"),
  descriptionEn: text("description_en"),
  bulletPointsEn: text("bullet_points_en"),
  keywordsEn: text("keywords_en"),
  titleAr: text("title_ar"),
  descriptionAr: text("description_ar"),
  bulletPointsAr: text("bullet_points_ar"),
  keywordsAr: text("keywords_ar"),
  seoScore: integer("seo_score"),
  status: productStatusEnum("status").notNull().default("draft"),
  noonProductId: text("noon_product_id"),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertProductSchema = createInsertSchema(productsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;
