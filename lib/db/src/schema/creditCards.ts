import { pgTable, serial, text, integer, numeric, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const creditCardsTable = pgTable("credit_cards", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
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
}, (table) => [index("credit_cards_user_id_idx").on(table.userId)]);

// userId is derived from the authenticated session, never from the request body.
export const insertCreditCardSchema = createInsertSchema(creditCardsTable).omit({ id: true, userId: true, createdAt: true });
export type InsertCreditCard = z.infer<typeof insertCreditCardSchema>;
export type CreditCard = typeof creditCardsTable.$inferSelect;
