import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const creditCardsTable = pgTable("credit_cards", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  bank: text("bank").notNull(),
  lastFourDigits: text("last_four_digits").notNull(),
  creditLimit: numeric("credit_limit", { precision: 12, scale: 2 }),
  dueDayOfMonth: integer("due_day_of_month").notNull(),
  billingCycleDay: integer("billing_cycle_day"),
  minimumPayment: numeric("minimum_payment", { precision: 12, scale: 2 }),
  color: text("color"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertCreditCardSchema = createInsertSchema(creditCardsTable).omit({ id: true, createdAt: true });
export type InsertCreditCard = z.infer<typeof insertCreditCardSchema>;
export type CreditCard = typeof creditCardsTable.$inferSelect;
