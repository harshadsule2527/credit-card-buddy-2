import { Layout } from "@/components/layout";
import { useListBills, useListCards, useCreateBill, useUpdateBill, useDeleteBill, useMarkBillPaid } from "@workspace/api-client-react";
import { getListBillsQueryKey } from "@workspace/api-client-react";
import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, CheckCircle2, Trash2, CalendarIcon, MoreHorizontal, Edit } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format, parseISO, differenceInDays } from "date-fns";
import { BillStatusBadge } from "@/components/bill-status-badge";
import { toast } from "sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { BillForm } from "@/components/bill-form";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ListBillsStatus, Bill } from "@workspace/api-client-react/api.schemas";

export default function BillsPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<ListBillsStatus | "all">("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<Bill | null>(null);

  const { data: bills, isLoading: isBillsLoading } = useListBills();
  const { data: cards, isLoading: isCardsLoading } = useListCards();

  const filteredBills = useMemo(() => {
    if (!bills) return [];
    if (filter === "all") return bills;
    return bills.filter(b => b.status === filter);
  }, [bills, filter]);

  const cardsMap = useMemo(() => {
    if (!cards) return new Map();
    const map = new Map();
    cards.forEach(c => map.set(c.id, c));
    return map;
  }, [cards]);

  const createBill = useCreateBill({
    mutation: {
      onSuccess: () => {
        toast.success("Bill added successfully");
        setIsCreateOpen(false);
        queryClient.invalidateQueries({ queryKey: getListBillsQueryKey() });
      },
      onError: () => toast.error("Failed to add bill")
    }
  });

  const updateBill = useUpdateBill({
    mutation: {
      onSuccess: () => {
        toast.success("Bill updated successfully");
        setEditingBill(null);
        queryClient.invalidateQueries({ queryKey: getListBillsQueryKey() });
      },
      onError: () => toast.error("Failed to update bill")
    }
  });

  const markPaid = useMarkBillPaid({
    mutation: {
      onSuccess: () => {
        toast.success("Bill marked as paid!");
        queryClient.invalidateQueries({ queryKey: getListBillsQueryKey() });
      },
      onError: () => toast.error("Failed to update bill")
    }
  });

  const deleteBill = useDeleteBill({
    mutation: {
      onSuccess: () => {
        toast.success("Bill deleted");
        queryClient.invalidateQueries({ queryKey: getListBillsQueryKey() });
      },
      onError: () => toast.error("Failed to delete bill")
    }
  });

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

  const getDueDateDisplay = (bill: Bill) => {
    const due = parseISO(bill.dueDate);
    const today = new Date();
    const diff = differenceInDays(due, today);
    const dateStr = format(due, 'MMM d, yyyy');

    if (bill.status === 'paid') {
      return <span className="text-muted-foreground">{dateStr}</span>;
    }
    if (bill.status === 'overdue') {
      const overDays = Math.abs(diff);
      return (
        <div>
          <div className="font-medium text-destructive">{dateStr}</div>
          <div className="text-xs text-destructive/80 font-semibold">{overDays} day{overDays !== 1 ? "s" : ""} overdue</div>
        </div>
      );
    }
    if (diff === 0) {
      return (
        <div>
          <div className="font-medium">{dateStr}</div>
          <div className="text-xs text-orange-600 font-semibold">Due today!</div>
        </div>
      );
    }
    if (diff <= 7) {
      return (
        <div>
          <div className="font-medium">{dateStr}</div>
          <div className="text-xs text-amber-600 font-semibold">In {diff} day{diff !== 1 ? "s" : ""}</div>
        </div>
      );
    }
    return <span>{dateStr}</span>;
  };

  // Count badges for filter tabs
  const counts = useMemo(() => {
    if (!bills) return {};
    return {
      all: bills.length,
      pending: bills.filter(b => b.status === 'pending').length,
      overdue: bills.filter(b => b.status === 'overdue').length,
      paid: bills.filter(b => b.status === 'paid').length,
    };
  }, [bills]);

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">All Bills</h1>
            <p className="text-muted-foreground mt-1">Track payments and manage upcoming dues.</p>
          </div>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Bill
          </Button>
        </div>

        <Card>
          <div className="p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <ToggleGroup
              type="single"
              value={filter}
              onValueChange={(val) => { if (val) setFilter(val as ListBillsStatus | "all"); }}
              className="justify-start flex-wrap gap-1"
            >
              <ToggleGroupItem value="all" className="gap-1.5 rounded-lg text-xs font-medium data-[state=on]:bg-primary data-[state=on]:text-primary-foreground px-3">
                All
                {counts.all !== undefined && <span className="bg-muted text-muted-foreground rounded-full px-1.5 py-0.5 text-[10px] font-bold data-[state=on]:bg-primary-foreground data-[state=on]:text-primary">{counts.all}</span>}
              </ToggleGroupItem>
              <ToggleGroupItem value="pending" className="gap-1.5 rounded-lg text-xs font-medium data-[state=on]:bg-primary data-[state=on]:text-primary-foreground px-3">
                Pending
                {counts.pending !== undefined && <span className="bg-muted text-muted-foreground rounded-full px-1.5 py-0.5 text-[10px] font-bold">{counts.pending}</span>}
              </ToggleGroupItem>
              <ToggleGroupItem value="overdue" className="gap-1.5 rounded-lg text-xs font-medium data-[state=on]:bg-destructive data-[state=on]:text-destructive-foreground px-3">
                Overdue
                {(counts.overdue ?? 0) > 0 && <span className="bg-destructive/20 text-destructive rounded-full px-1.5 py-0.5 text-[10px] font-bold">{counts.overdue}</span>}
              </ToggleGroupItem>
              <ToggleGroupItem value="paid" className="gap-1.5 rounded-lg text-xs font-medium data-[state=on]:bg-emerald-600 data-[state=on]:text-white px-3">
                Paid
                {counts.paid !== undefined && <span className="bg-muted text-muted-foreground rounded-full px-1.5 py-0.5 text-[10px] font-bold">{counts.paid}</span>}
              </ToggleGroupItem>
            </ToggleGroup>
            <div className="text-sm text-muted-foreground">
              {filteredBills.length} bill{filteredBills.length !== 1 && "s"}
            </div>
          </div>

          <CardContent className="p-0">
            {isBillsLoading || isCardsLoading ? (
              <div className="space-y-3 p-4">
                {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
              </div>
            ) : filteredBills.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-20" />
                <h3 className="text-lg font-medium text-foreground mb-1">No bills found</h3>
                <p className="text-sm">No bills match the current filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[110px]">Status</TableHead>
                      <TableHead>Card</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="w-[60px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredBills.map((bill) => {
                      const card = cardsMap.get(bill.cardId);
                      return (
                        <TableRow
                          key={bill.id}
                          className={
                            bill.status === 'overdue'
                              ? 'bg-destructive/5 hover:bg-destructive/10'
                              : ''
                          }
                        >
                          <TableCell>
                            <BillStatusBadge status={bill.status} />
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {card
                                ? <span>{card.bank} {card.name}</span>
                                : `Card #${bill.cardId}`}
                            </div>
                            {card && (
                              <div className="text-xs text-muted-foreground font-mono">•• {card.lastFourDigits}</div>
                            )}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {getDueDateDisplay(bill)}
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <div className="font-bold tabular-nums">{formatMoney(bill.amount)}</div>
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
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Bill</DialogTitle>
            <DialogDescription>Record a new statement balance to track.</DialogDescription>
          </DialogHeader>
          {cards && (
            <BillForm
              cards={cards}
              onSubmit={(data) => createBill.mutate({ data: data as any })}
              isLoading={createBill.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingBill} onOpenChange={(open) => !open && setEditingBill(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Bill</DialogTitle>
          </DialogHeader>
          {cards && editingBill && (
            <BillForm
              cards={cards}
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
