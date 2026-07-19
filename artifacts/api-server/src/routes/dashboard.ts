import { Router } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, billsTable, creditCardsTable } from "@workspace/db";
import { parseBillWithCard } from "../lib/transformers";
import {
  GetDashboardSummaryResponse,
  GetUpcomingBillsResponse,
  GetOverdueBillsResponse,
} from "@workspace/api-zod";

const router = Router();

function getTodayStr(): string {
  return new Date().toISOString().split("T")[0];
}

function getSevenDaysFromNow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().split("T")[0];
}

function getStartOfMonth(): string {
  const d = new Date();
  d.setDate(1);
  return d.toISOString().split("T")[0];
}

function getEndOfMonth(): string {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  d.setDate(0);
  return d.toISOString().split("T")[0];
}

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const today = getTodayStr();
  const sevenDays = getSevenDaysFromNow();
  const startOfMonth = getStartOfMonth();
  const endOfMonth = getEndOfMonth();

  // Auto-mark overdue bills
  await db.update(billsTable)
    .set({ status: "overdue" })
    .where(
      and(
        eq(billsTable.status, "pending"),
        sql`${billsTable.dueDate} < ${today}`,
      )
    );

  const [cards] = await db.select({ count: sql<number>`count(*)::int` }).from(creditCardsTable);
  const totalCards = cards?.count ?? 0;

  const pendingBills = await db.select({ amount: billsTable.amount })
    .from(billsTable)
    .where(sql`${billsTable.status} IN ('pending', 'overdue')`);
  const totalOutstanding = pendingBills.reduce((sum, b) => sum + Number(b.amount), 0);

  const [overdueResult] = await db.select({ count: sql<number>`count(*)::int`, total: sql<string>`coalesce(sum(${billsTable.amount}), 0)` })
    .from(billsTable)
    .where(eq(billsTable.status, "overdue"));
  const overdueCount = overdueResult?.count ?? 0;
  const overdueAmount = Number(overdueResult?.total ?? 0);

  const upcomingBills = await db.select({ count: sql<number>`count(*)::int`, total: sql<string>`coalesce(sum(${billsTable.amount}), 0)` })
    .from(billsTable)
    .where(
      and(
        sql`${billsTable.status} IN ('pending', 'overdue')`,
        sql`${billsTable.dueDate} >= ${today}`,
        sql`${billsTable.dueDate} <= ${sevenDays}`,
      )
    );
  const dueSoonCount = upcomingBills[0]?.count ?? 0;
  const dueSoonAmount = Number(upcomingBills[0]?.total ?? 0);

  const [paidResult] = await db.select({ total: sql<string>`coalesce(sum(${billsTable.amount}), 0)` })
    .from(billsTable)
    .where(
      and(
        eq(billsTable.status, "paid"),
        sql`${billsTable.dueDate} >= ${startOfMonth}`,
        sql`${billsTable.dueDate} <= ${endOfMonth}`,
      )
    );
  const totalPaidThisMonth = Number(paidResult?.total ?? 0);

  const summary = {
    totalCards,
    totalOutstanding,
    overdueCount,
    dueSoonCount,
    totalPaidThisMonth,
    overdueAmount,
    dueSoonAmount,
  };

  res.json(GetDashboardSummaryResponse.parse(summary));
});

router.get("/dashboard/upcoming", async (req, res): Promise<void> => {
  const today = getTodayStr();
  const sevenDays = getSevenDaysFromNow();

  const bills = await db
    .select({
      id: billsTable.id,
      cardId: billsTable.cardId,
      amount: billsTable.amount,
      dueDate: billsTable.dueDate,
      status: billsTable.status,
      minimumPayment: billsTable.minimumPayment,
      paidAt: billsTable.paidAt,
      notes: billsTable.notes,
      createdAt: billsTable.createdAt,
      card: {
        id: creditCardsTable.id,
        name: creditCardsTable.name,
        bank: creditCardsTable.bank,
        lastFourDigits: creditCardsTable.lastFourDigits,
        creditLimit: creditCardsTable.creditLimit,
        dueDayOfMonth: creditCardsTable.dueDayOfMonth,
        billingCycleDay: creditCardsTable.billingCycleDay,
        minimumPayment: creditCardsTable.minimumPayment,
        color: creditCardsTable.color,
        notes: creditCardsTable.notes,
        createdAt: creditCardsTable.createdAt,
      },
    })
    .from(billsTable)
    .innerJoin(creditCardsTable, eq(billsTable.cardId, creditCardsTable.id))
    .where(
      and(
        sql`${billsTable.status} IN ('pending', 'overdue')`,
        sql`${billsTable.dueDate} >= ${today}`,
        sql`${billsTable.dueDate} <= ${sevenDays}`,
      )
    )
    .orderBy(billsTable.dueDate);

  res.json(GetUpcomingBillsResponse.parse(bills.map(parseBillWithCard)));
});

router.get("/dashboard/overdue", async (req, res): Promise<void> => {
  const today = getTodayStr();

  // Auto-mark overdue bills
  await db.update(billsTable)
    .set({ status: "overdue" })
    .where(
      and(
        eq(billsTable.status, "pending"),
        sql`${billsTable.dueDate} < ${today}`,
      )
    );

  const bills = await db
    .select({
      id: billsTable.id,
      cardId: billsTable.cardId,
      amount: billsTable.amount,
      dueDate: billsTable.dueDate,
      status: billsTable.status,
      minimumPayment: billsTable.minimumPayment,
      paidAt: billsTable.paidAt,
      notes: billsTable.notes,
      createdAt: billsTable.createdAt,
      card: {
        id: creditCardsTable.id,
        name: creditCardsTable.name,
        bank: creditCardsTable.bank,
        lastFourDigits: creditCardsTable.lastFourDigits,
        creditLimit: creditCardsTable.creditLimit,
        dueDayOfMonth: creditCardsTable.dueDayOfMonth,
        billingCycleDay: creditCardsTable.billingCycleDay,
        minimumPayment: creditCardsTable.minimumPayment,
        color: creditCardsTable.color,
        notes: creditCardsTable.notes,
        createdAt: creditCardsTable.createdAt,
      },
    })
    .from(billsTable)
    .innerJoin(creditCardsTable, eq(billsTable.cardId, creditCardsTable.id))
    .where(eq(billsTable.status, "overdue"))
    .orderBy(billsTable.dueDate);

  res.json(GetOverdueBillsResponse.parse(bills.map(parseBillWithCard)));
});

export default router;
