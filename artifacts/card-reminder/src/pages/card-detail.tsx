import { Layout } from "@/components/layout";
import { useGetCard, useListCardBills, useDeleteBill, useMarkBillPaid, useCreateBill, useUpdateBill } from "@workspace/api-client-react";
import { getGetCardQueryKey, getListCardBillsQueryKey } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus, CheckCircle2, Edit, Trash2, CalendarIcon, MoreHorizontal } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format, parseISO, differenceInDays } from "date-fns";
import { BillStatusBadge } from "@/components/bill-status-badge";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { BillForm } from "@/components/bill-form";
import { CreditCardVisual } from "@/components/credit-card-visual";
import type { Bill } from "@workspace/api-client-react/api.schemas";

export default function CardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const cardId = parseInt(id || "0", 10);
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<Bill | null>(null);

  const { data: card, isLoading: isCardLoading } = useGetCard(cardId, {
    query: { enabled: !!cardId, queryKey: getGetCardQueryKey(cardId) }
  });

  const { data: bills, isLoading: isBillsLoading } = useListCardBills(cardId, {
    query: { enabled: !!cardId, queryKey: getListCardBillsQueryKey(cardId) }
  });

  const createBill = useCreateBill({
    mutation: {
      onSuccess: () => {
        toast.success("Bill added successfully");
        setIsCreateOpen(false);
        queryClient.invalidateQueries({ queryKey: getListCardBillsQueryKey(cardId) });
      },
      onError: () => toast.error("Failed to add bill")
    }
  });

  const updateBill = useUpdateBill({
    mutation: {
      onSuccess: () => {
        toast.success("Bill updated successfully");
        setEditingBill(null);
        queryClient.invalidateQueries({ queryKey: getListCardBillsQueryKey(cardId) });
      },
      onError: () => toast.error("Failed to update bill")
    }
  });

  const markPaid = useMarkBillPaid({
    mutation: {
      onSuccess: () => {
        toast.success("Bill marked as paid!");
        queryClient.invalidateQueries({ queryKey: getListCardBillsQueryKey(cardId) });
      },
      onError: () => toast.error("Failed to update bill")
    }
  });

  const deleteBill = useDeleteBill({
    mutation: {
      onSuccess: () => {
        toast.success("Bill deleted");
        queryClient.invalidateQueries({ queryKey: getListCardBillsQueryKey(cardId) });
      },
      onError: () => toast.error("Failed to delete bill")
    }
  });

  if (isCardLoading) {
    return (
      <Layout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      </Layout>
    );
  }

  if (!card) {
    return (
      <Layout>
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold mb-2">Card Not Found</h2>
          <p className="text-muted-foreground mb-6">The credit card you're looking for doesn't exist.</p>
          <Button asChild><Link href="/cards">Back to Cards</Link></Button>
        </div>
      </Layout>
    );
  }

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

  const getDueBadge = (bill: Bill) => {
    if (bill.status === 'paid') return null;
    const today = new Date();
    const due = parseISO(bill.dueDate);
    const diff = differenceInDays(due, today);
    if (diff < 0) return <span className="text-xs text-destructive font-semibold">{Math.abs(diff)}d overdue</span>;
    if (diff === 0) return <span className="text-xs text-orange-600 font-semibold">Due today</span>;
    if (diff <= 7) return <span className="text-xs text-amber-600 font-semibold">In {diff}d</span>;
    return null;
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild className="rounded-full shrink-0">
            <Link href="/cards"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{card.bank} {card.name}</h1>
            <p className="text-muted-foreground font-mono text-sm">•••• •••• •••• {card.lastFourDigits}</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Left: Bill history */}
          <div className="md:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Bill History</CardTitle>
                    <CardDescription>All recorded statements and payments</CardDescription>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setIsCreateOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" /> Add Bill
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {isBillsLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                  </div>
                ) : bills?.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <CalendarIcon className="h-10 w-10 mx-auto mb-3 opacity-20" />
                    <p>No bills recorded for this card yet.</p>
                    <Button className="mt-4" size="sm" onClick={() => setIsCreateOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" /> Add First Bill
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border overflow-hidden">
                    <Table>
                      <TableHeader className="bg-muted/40">
                        <TableRow>
                          <TableHead>Status</TableHead>
                          <TableHead>Due Date</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead className="w-[60px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {bills?.map((bill) => (
                          <TableRow key={bill.id} className={bill.status === 'overdue' ? 'bg-destructive/5' : ''}>
                            <TableCell>
                              <BillStatusBadge status={bill.status} />
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              <div className="font-medium">{format(parseISO(bill.dueDate), 'MMM d, yyyy')}</div>
                              {getDueBadge(bill)}
                            </TableCell>
                            <TableCell className="text-right font-bold whitespace-nowrap tabular-nums">
                              {formatMoney(bill.amount)}
                              {bill.minimumPayment && (
                                <div className="text-xs font-normal text-muted-foreground">
                                  Min: {formatMoney(bill.minimumPayment)}
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {bill.status !== 'paid' && (
                                    <DropdownMenuItem onClick={() => markPaid.mutate({ id: bill.id })}>
                                      <CheckCircle2 className="h-4 w-4 mr-2 text-emerald-600" />
                                      Mark Paid
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem onClick={() => setEditingBill(bill)}>
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit Bill
                                  </DropdownMenuItem>
                                  <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => deleteBill.mutate({ id: bill.id })}>
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: Card visual + details */}
          <div className="space-y-4">
            <CreditCardVisual card={card} />

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Card Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment Due</span>
                  <span className="font-semibold">Day {card.dueDayOfMonth}</span>
                </div>
                {card.billingCycleDay && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Billing Cycle</span>
                    <span className="font-semibold">Day {card.billingCycleDay}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Credit Limit</span>
                  <span className="font-semibold">{card.creditLimit ? formatMoney(card.creditLimit) : "Not set"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Default Min Payment</span>
                  <span className="font-semibold">{card.minimumPayment ? formatMoney(card.minimumPayment) : "Not set"}</span>
                </div>
                {card.notes && (
                  <div className="pt-3 border-t">
                    <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Notes</p>
                    <p className="text-sm whitespace-pre-wrap">{card.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Add Bill Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Bill</DialogTitle>
            <DialogDescription>
              Record a new statement balance for {card.bank} {card.name}.
            </DialogDescription>
          </DialogHeader>
          <BillForm
            cards={[card]}
            defaultValues={{ cardId: card.id }}
            onSubmit={(data) => createBill.mutate({ data: data as any })}
            isLoading={createBill.isPending}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Bill Dialog */}
      <Dialog open={!!editingBill} onOpenChange={(open) => !open && setEditingBill(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Bill</DialogTitle>
          </DialogHeader>
          {editingBill && (
            <BillForm
              cards={[card]}
              defaultValues={editingBill}
              onSubmit={(data) => updateBill.mutate({ id: editingBill.id, data: data as any })}
              isLoading={updateBill.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
