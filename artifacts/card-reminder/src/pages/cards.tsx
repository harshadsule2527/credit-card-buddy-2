import { Layout } from "@/components/layout";
import { useListCards, useCreateCard, useUpdateCard, useDeleteCard } from "@workspace/api-client-react";
import { getListCardsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, CreditCard as CardIcon, Edit, Trash2, MoreVertical, ExternalLink, CalendarDays, DollarSign } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { CardForm } from "@/components/card-form";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Link } from "wouter";
import type { CreditCard } from "@workspace/api-client-react/api.schemas";
import { CreditCardVisual } from "@/components/credit-card-visual";

export default function CardsPage() {
  const queryClient = useQueryClient();
  const { data: cards, isLoading } = useListCards();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
  const [deletingCard, setDeletingCard] = useState<CreditCard | null>(null);

  const createCard = useCreateCard({
    mutation: {
      onSuccess: () => {
        toast.success("Card added successfully");
        setIsCreateOpen(false);
        queryClient.invalidateQueries({ queryKey: getListCardsQueryKey() });
      },
      onError: () => toast.error("Failed to add card")
    }
  });

  const updateCard = useUpdateCard({
    mutation: {
      onSuccess: () => {
        toast.success("Card updated successfully");
        setEditingCard(null);
        queryClient.invalidateQueries({ queryKey: getListCardsQueryKey() });
      },
      onError: () => toast.error("Failed to update card")
    }
  });

  const deleteCard = useDeleteCard({
    mutation: {
      onSuccess: () => {
        toast.success("Card deleted successfully");
        setDeletingCard(null);
        queryClient.invalidateQueries({ queryKey: getListCardsQueryKey() });
      },
      onError: () => toast.error("Failed to delete card")
    }
  });

  const formatMoney = (amount: number | null | undefined) => {
    if (amount === null || amount === undefined) return "N/A";
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Cards</h1>
            <p className="text-muted-foreground mt-1">Manage your credit cards and billing cycles.</p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Card
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[520px]">
              <DialogHeader>
                <DialogTitle>Add New Credit Card</DialogTitle>
                <DialogDescription>
                  Fill in your card details to start tracking due dates and bills.
                </DialogDescription>
              </DialogHeader>
              <CardForm
                onSubmit={(data) => createCard.mutate({ data: data as any })}
                isLoading={createCard.isPending}
              />
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-72 rounded-2xl" />)}
          </div>
        ) : cards?.length === 0 ? (
          <Card className="border-dashed bg-transparent shadow-none">
            <CardContent className="flex flex-col items-center justify-center p-16 text-center text-muted-foreground">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <CardIcon className="h-8 w-8 text-primary/50" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">No cards added yet</h3>
              <p className="mb-6 text-sm max-w-xs">Add your first credit card to start tracking due dates and never miss a payment.</p>
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Card
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {cards?.map(card => (
              <div key={card.id} className="group flex flex-col rounded-2xl overflow-hidden border bg-card shadow-sm hover:shadow-md transition-all">
                {/* Visual Credit Card */}
                <div className="relative">
                  <CreditCardVisual card={card} className="rounded-none" />
                  {/* Actions overlay */}
                  <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="secondary" size="icon" className="h-8 w-8 rounded-full bg-black/30 hover:bg-black/50 border-0 text-white">
                          <MoreVertical className="h-4 w-4" />
                          <span className="sr-only">Actions</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/cards/${card.id}`} className="cursor-pointer flex items-center">
                            <ExternalLink className="mr-2 h-4 w-4" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer" onClick={() => setEditingCard(card)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Card
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer text-destructive focus:text-destructive" onClick={() => setDeletingCard(card)}>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Card Footer Info */}
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" />
                      <span>Due every <strong className="text-foreground">day {card.dueDayOfMonth}</strong></span>
                    </div>
                    {card.creditLimit && (
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <DollarSign className="h-3.5 w-3.5" />
                        <span className="font-medium text-foreground">{formatMoney(card.creditLimit)}</span>
                      </div>
                    )}
                  </div>

                  <Button variant="outline" className="w-full text-sm mt-auto" asChild>
                    <Link href={`/cards/${card.id}`}>
                      View History & Bills
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingCard} onOpenChange={(open) => !open && setEditingCard(null)}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Edit Credit Card</DialogTitle>
          </DialogHeader>
          {editingCard && (
            <CardForm
              defaultValues={editingCard}
              onSubmit={(data) => updateCard.mutate({ id: editingCard.id, data })}
              isLoading={updateCard.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Alert */}
      <AlertDialog open={!!deletingCard} onOpenChange={(open) => !open && setDeletingCard(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this card?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deletingCard?.bank} {deletingCard?.name}</strong> (••{deletingCard?.lastFourDigits}) and all of its associated bills. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                if (deletingCard) deleteCard.mutate({ id: deletingCard.id });
              }}
            >
              {deleteCard.isPending ? "Deleting..." : "Delete Card"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
