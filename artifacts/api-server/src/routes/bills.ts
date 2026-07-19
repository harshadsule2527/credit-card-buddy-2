import { Router } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, billsTable } from "@workspace/db";
import { parseBill } from "../lib/transformers";
import { todayIST } from "../lib/dates";
import {
  CreateBillBody,
  UpdateBillBody,
  GetBillParams,
  UpdateBillParams,
  DeleteBillParams,
  MarkBillPaidParams,
  ListBillsQueryParams,
  ListBillsResponse,
  CreateBillResponse,
  GetBillResponse,
  UpdateBillResponse,
  MarkBillPaidResponse,
} from "@workspace/api-zod";

const router = Router();

router.get("/bills", async (req, res): Promise<void> => {
  const queryParsed = ListBillsQueryParams.safeParse(req.query);
  if (!queryParsed.success) {
    res.status(400).json({ error: queryParsed.error.message });
    return;
  }
  const { status } = queryParsed.data;

  const today = todayIST();
  // Auto-mark past-due pending bills as overdue
  await db.update(billsTable)
    .set({ status: "overdue" })
    .where(
      and(
        eq(billsTable.status, "pending"),
        sql`${billsTable.dueDate} < ${today}`,
      )
    );

  const bills = status
    ? await db.select().from(billsTable).where(eq(billsTable.status, status)).orderBy(billsTable.dueDate)
    : await db.select().from(billsTable).orderBy(billsTable.dueDate);

  res.json(ListBillsResponse.parse(bills.map(parseBill)));
});

router.post("/bills", async (req, res): Promise<void> => {
  const parsed = CreateBillBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { data } = parsed;
  const dueDate = data.dueDate instanceof Date
    ? data.dueDate.toISOString().split("T")[0]
    : String(data.dueDate);
  const [bill] = await db.insert(billsTable).values({
    cardId: data.cardId,
    amount: String(data.amount),
    dueDate,
    status: "pending",
    minimumPayment: data.minimumPayment != null ? String(data.minimumPayment) : null,
    notes: data.notes ?? null,
  }).returning();
  res.status(201).json(CreateBillResponse.parse(parseBill(bill)));
});

router.get("/bills/:id", async (req, res): Promise<void> => {
  const paramsRaw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetBillParams.safeParse({ id: parseInt(paramsRaw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [bill] = await db.select().from(billsTable).where(eq(billsTable.id, params.data.id));
  if (!bill) {
    res.status(404).json({ error: "Bill not found" });
    return;
  }
  res.json(GetBillResponse.parse(parseBill(bill)));
});

router.put("/bills/:id", async (req, res): Promise<void> => {
  const paramsRaw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateBillParams.safeParse({ id: parseInt(paramsRaw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const parsed = UpdateBillBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { data } = parsed;
  const updates: Partial<typeof billsTable.$inferInsert> = {};
  if (data.amount !== undefined) updates.amount = String(data.amount);
  if (data.dueDate !== undefined) updates.dueDate = data.dueDate instanceof Date
    ? data.dueDate.toISOString().split("T")[0]
    : String(data.dueDate);
  if (data.status !== undefined) updates.status = data.status;
  if (data.minimumPayment !== undefined) updates.minimumPayment = data.minimumPayment != null ? String(data.minimumPayment) : null;
  if (data.notes !== undefined) updates.notes = data.notes ?? null;

  const [bill] = await db.update(billsTable).set(updates).where(eq(billsTable.id, params.data.id)).returning();
  if (!bill) {
    res.status(404).json({ error: "Bill not found" });
    return;
  }
  res.json(UpdateBillResponse.parse(parseBill(bill)));
});

router.delete("/bills/:id", async (req, res): Promise<void> => {
  const paramsRaw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteBillParams.safeParse({ id: parseInt(paramsRaw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(billsTable).where(eq(billsTable.id, params.data.id));
  res.status(204).send();
});

router.patch("/bills/:id/pay", async (req, res): Promise<void> => {
  const paramsRaw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = MarkBillPaidParams.safeParse({ id: parseInt(paramsRaw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [bill] = await db.update(billsTable)
    .set({ status: "paid", paidAt: new Date() })
    .where(eq(billsTable.id, params.data.id))
    .returning();
  if (!bill) {
    res.status(404).json({ error: "Bill not found" });
    return;
  }
  res.json(MarkBillPaidResponse.parse(parseBill(bill)));
});

export default router;
