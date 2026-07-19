import { useGetDashboardSummary, useGetUpcomingBills, useGetOverdueBills, useMarkBillPaid } from "@workspace/api-client-react";
import { getGetDashboardSummaryQueryKey, getGetUpcomingBillsQueryKey, getGetOverdueBillsQueryKey } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, CalendarDays, CheckCircle2, CreditCard, DollarSign, Clock } from "lucide-react";
import { BillStatusBadge } from "@/components/bill-status-badge";
import { Button } from "@/components/ui/button";
import { format, parseISO, differenceInDays } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary();
  const { data: upcomingBills, isLoading: isUpcomingLoading } = useGetUpcomingBills();
  const { data: overdueBills, isLoading: isOverdueLoading } = useGetOverdueBills();

  const markPaid = useMarkBillPaid({
    mutation: {
      onSuccess: () => {
        toast.success("Bill marked as paid! 🎉");
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetUpcomingBillsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetOverdueBillsQueryKey() });
      },
      onError: () => toast.error("Failed to mark bill as paid")
    }
  });

  const fmt = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'USD' }).format(amount);

  const daysOverdue = (dueDateStr: string) => {
    const diff = differenceInDays(new Date(), parseISO(dueDateStr));
    return diff > 0 ? diff : 0;
  };

  const daysUntilDue = (dueDateStr: string) => {
    const diff = differenceInDays(parseISO(dueDateStr), new Date());
    return diff >= 0 ? diff : 0;
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
          <p className="text-muted-foreground mt-1">Your credit card bills at a glance.</p>
        </div>

        {/* Summary Stats */}
        {isSummaryLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}
          </div>
        ) : summary && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Total Outstanding */}
            <div className="rounded-2xl border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-muted-foreground">Total Outstanding</p>
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <DollarSign className="h-4 w-4 text-primary" />
                </div>
              </div>
              <p className="text-2xl font-bold tabular-nums">{fmt(summary.totalOutstanding)}</p>
              <p className="text-xs text-muted-foreground mt-1">Across all pending bills</p>
            </div>

            {/* Overdue */}
            <div className={`rounded-2xl border p-5 shadow-sm transition-colors ${summary.overdueCount > 0 ? "border-destructive/40 bg-destructive/5" : "bg-card"}`}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-muted-foreground">Overdue Amount</p>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${summary.overdueCount > 0 ? "bg-destructive/15" : "bg-muted"}`}>
                  <AlertTriangle className={`h-4 w-4 ${summary.overdueCount > 0 ? "text-destructive" : "text-muted-foreground"}`} />
                </div>
              </div>
              <p className={`text-2xl font-bold tabular-nums ${summary.overdueCount > 0 ? "text-destructive" : ""}`}>
                {fmt(summary.overdueAmount)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {summary.overdueCount} bill{summary.overdueCount !== 1 ? "s" : ""} need attention
              </p>
            </div>

            {/* Due Soon */}
            <div className={`rounded-2xl border p-5 shadow-sm ${summary.dueSoonCount > 0 ? "border-amber-400/40 bg-amber-50/50 dark:bg-amber-950/20" : "bg-card"}`}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-muted-foreground">Due in 7 Days</p>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${summary.dueSoonCount > 0 ? "bg-amber-100 dark:bg-amber-900/30" : "bg-muted"}`}>
                  <CalendarDays className={`h-4 w-4 ${summary.dueSoonCount > 0 ? "text-amber-600" : "text-muted-foreground"}`} />
                </div>
              </div>
              <p className="text-2xl font-bold tabular-nums">{fmt(summary.dueSoonAmount)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {summary.dueSoonCount} upcoming bill{summary.dueSoonCount !== 1 ? "s" : ""}
              </p>
            </div>

            {/* Paid This Month */}
            <div className="rounded-2xl border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-muted-foreground">Paid This Month</p>
                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
              </div>
              <p className="text-2xl font-bold tabular-nums text-emerald-600">{fmt(summary.totalPaidThisMonth)}</p>
              <p className="text-xs text-muted-foreground mt-1">Great work keeping up! ✨</p>
            </div>
          </div>
        )}

        {/* Bills Grid */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Overdue Bills */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <h2 className="text-xl font-bold">Action Required</h2>
              {(overdueBills?.length ?? 0) > 0 && (
                <span className="ml-auto text-xs font-semibold bg-destructive text-destructive-foreground px-2 py-0.5 rounded-full">
                  {overdueBills?.length}
                </span>
              )}
            </div>

            {isOverdueLoading ? (
              <div className="space-y-3">
                {[1, 2].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}
              </div>
            ) : overdueBills?.length === 0 ? (
              <div className="rounded-2xl border border-dashed p-10 text-center">
                <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                </div>
                <p className="font-semibold">You're all caught up!</p>
                <p className="text-sm text-muted-foreground mt-1">No overdue bills right now.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {overdueBills?.map(bill => {
                  const over = daysOverdue(bill.dueDate);
                  return (
                    <div key={bill.id} className="rounded-2xl border border-destructive/30 bg-destructive/5 overflow-hidden shadow-sm">
                      <div className="h-1 bg-destructive/80" />
                      <div className="p-4 flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <BillStatusBadge status="overdue" />
                            <span className="text-xs text-destructive font-semibold flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {over} day{over !== 1 ? "s" : ""} overdue
                            </span>
                          </div>
                          <h3 className="font-semibold truncate">
                            <Link href={`/cards/${bill.cardId}`} className="hover:underline">
                              {bill.card.bank} {bill.card.name}
                            </Link>
                          </h3>
                          <p className="text-xs text-muted-foreground font-mono mt-0.5">
                            •••• {bill.card.lastFourDigits} · Due {format(parseISO(bill.dueDate), 'MMM d, yyyy')}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xl font-bold text-destructive tabular-nums">{fmt(bill.amount)}</div>
                          {bill.minimumPayment && (
                            <p className="text-xs text-muted-foreground mt-0.5">Min: {fmt(bill.minimumPayment)}</p>
                          )}
                          <Button
                            size="sm"
                            className="mt-2 w-full bg-destructive hover:bg-destructive/90 text-white text-xs"
                            onClick={() => markPaid.mutate({ id: bill.id })}
                            disabled={markPaid.isPending}
                          >
                            Mark Paid
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upcoming Bills */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-amber-500" />
              <h2 className="text-xl font-bold">Upcoming (7 Days)</h2>
              {(upcomingBills?.length ?? 0) > 0 && (
                <span className="ml-auto text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 px-2 py-0.5 rounded-full">
                  {upcomingBills?.length}
                </span>
              )}
            </div>

            {isUpcomingLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 rounded-2xl" />)}
              </div>
            ) : upcomingBills?.length === 0 ? (
              <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
                <CreditCard className="h-8 w-8 mx-auto mb-3 opacity-20" />
                <p className="text-sm">No bills due in the next 7 days.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingBills?.map(bill => {
                  const days = daysUntilDue(bill.dueDate);
                  const urgency = days === 0 ? "text-destructive" : days <= 2 ? "text-orange-600" : "text-amber-600";
                  const urgencyBg = days === 0 ? "bg-destructive/10 text-destructive" : days <= 2 ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
                  return (
                    <div key={bill.id} className="rounded-2xl border bg-card overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                      <div className="h-1 bg-amber-400" />
                      <div className="p-4 flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${urgencyBg}`}>
                              {days === 0 ? "Due today!" : `Due in ${days} day${days !== 1 ? "s" : ""}`}
                            </span>
                          </div>
                          <h3 className="font-semibold truncate">
                            <Link href={`/cards/${bill.cardId}`} className="hover:underline">
                              {bill.card.bank} {bill.card.name}
                            </Link>
                          </h3>
                          <p className="text-xs text-muted-foreground font-mono mt-0.5">
                            •••• {bill.card.lastFourDigits} · {format(parseISO(bill.dueDate), 'MMM d, yyyy')}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className={`text-xl font-bold tabular-nums ${urgency}`}>{fmt(bill.amount)}</div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="mt-2 text-xs"
                            onClick={() => markPaid.mutate({ id: bill.id })}
                            disabled={markPaid.isPending}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                            Mark Paid
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
