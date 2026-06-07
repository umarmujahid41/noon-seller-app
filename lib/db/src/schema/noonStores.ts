import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const noonStoresTable = pgTable("noon_stores", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  storeName: text("store_name"),
  apiKey: text("api_key").notNull(),
  isVerified: boolean("is_verified").notNull().default(false),
  connectedAt: timestamp("connected_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertNoonStoreSchema = createInsertSchema(noonStoresTable).omit({ id: true, connectedAt: true, updatedAt: true });
export type InsertNoonStore = z.infer<typeof insertNoonStoreSchema>;
export type NoonStore = typeof noonStoresTable.$inferSelect;
