import { Router } from "express";
import { and, eq } from "drizzle-orm";
import { db, creditCardsTable, billsTable } from "@workspace/db";
import {
  CreateCardBody,
  UpdateCardBody,
  GetCardParams,
  UpdateCardParams,
  DeleteCardParams,
  ListCardsResponse,
  CreateCardResponse,
  GetCardResponse,
  UpdateCardResponse,
  ListCardBillsParams,
  ListCardBillsResponse,
} from "@workspace/api-zod";
import { parseCard, parseBill } from "../lib/transformers";

const router = Router();

router.get("/cards", async (req, res): Promise<void> => {
  const cards = await db
    .select()
    .from(creditCardsTable)
    .where(eq(creditCardsTable.userId, req.userId!))
    .orderBy(creditCardsTable.createdAt);
  res.json(ListCardsResponse.parse(cards.map(parseCard)));
});

router.post("/cards", async (req, res): Promise<void> => {
  const parsed = CreateCardBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { data } = parsed;
  const [card] = await db.insert(creditCardsTable).values({
    userId: req.userId!,
    name: data.name,
    bank: data.bank,
    lastFourDigits: data.lastFourDigits,
    creditLimit: data.creditLimit != null ? String(data.creditLimit) : null,
    dueDayOfMonth: data.dueDayOfMonth,
    billingCycleDay: data.billingCycleDay ?? null,
    minimumPayment: data.minimumPayment != null ? String(data.minimumPayment) : null,
    color: data.color ?? null,
    notes: data.notes ?? null,
  }).returning();
  res.status(201).json(CreateCardResponse.parse(parseCard(card)));
});

router.get("/cards/:id", async (req, res): Promise<void> => {
  const paramsRaw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetCardParams.safeParse({ id: parseInt(paramsRaw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [card] = await db
    .select()
    .from(creditCardsTable)
    .where(and(eq(creditCardsTable.id, params.data.id), eq(creditCardsTable.userId, req.userId!)));
  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  res.json(GetCardResponse.parse(parseCard(card)));
});

router.put("/cards/:id", async (req, res): Promise<void> => {
  const paramsRaw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateCardParams.safeParse({ id: parseInt(paramsRaw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const parsed = UpdateCardBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { data } = parsed;
  const updates: Partial<typeof creditCardsTable.$inferInsert> = {};
  if (data.name !== undefined) updates.name = data.name;
  if (data.bank !== undefined) updates.bank = data.bank;
  if (data.lastFourDigits !== undefined) updates.lastFourDigits = data.lastFourDigits;
  if (data.creditLimit !== undefined) updates.creditLimit = data.creditLimit != null ? String(data.creditLimit) : null;
  if (data.dueDayOfMonth !== undefined) updates.dueDayOfMonth = data.dueDayOfMonth;
  if (data.billingCycleDay !== undefined) updates.billingCycleDay = data.billingCycleDay ?? null;
  if (data.minimumPayment !== undefined) updates.minimumPayment = data.minimumPayment != null ? String(data.minimumPayment) : null;
  if (data.color !== undefined) updates.color = data.color ?? null;
  if (data.notes !== undefined) updates.notes = data.notes ?? null;

  const [card] = await db
    .update(creditCardsTable)
    .set(updates)
    .where(and(eq(creditCardsTable.id, params.data.id), eq(creditCardsTable.userId, req.userId!)))
    .returning();
  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  res.json(UpdateCardResponse.parse(parseCard(card)));
});

router.delete("/cards/:id", async (req, res): Promise<void> => {
  const paramsRaw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteCardParams.safeParse({ id: parseInt(paramsRaw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db
    .delete(creditCardsTable)
    .where(and(eq(creditCardsTable.id, params.data.id), eq(creditCardsTable.userId, req.userId!)));
  res.status(204).send();
});

router.get("/cards/:id/bills", async (req, res): Promise<void> => {
  const paramsRaw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = ListCardBillsParams.safeParse({ id: parseInt(paramsRaw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  // Ensure the card belongs to the caller before listing its bills.
  const [card] = await db
    .select({ id: creditCardsTable.id })
    .from(creditCardsTable)
    .where(and(eq(creditCardsTable.id, params.data.id), eq(creditCardsTable.userId, req.userId!)));
  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  const bills = await db.select().from(billsTable)
    .where(and(eq(billsTable.cardId, params.data.id), eq(billsTable.userId, req.userId!)))
    .orderBy(billsTable.dueDate);
  res.json(ListCardBillsResponse.parse(bills.map(parseBill)));
});

export default router;
