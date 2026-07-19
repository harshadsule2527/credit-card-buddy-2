import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BillInput, BillUpdate, CreditCard } from "@workspace/api-client-react/api.schemas";
import { DialogFooter } from "@/components/ui/dialog";

const billSchema = z.object({
  cardId: z.coerce.number().min(1, "Please select a card"),
  amount: z.coerce.number().min(0, "Amount must be positive"),
  dueDate: z.date({
    required_error: "A due date is required.",
  }),
  minimumPayment: z.coerce.number().min(0).nullable().optional(),
  notes: z.string().nullable().optional(),
});

type BillFormValues = z.infer<typeof billSchema>;

interface BillFormProps {
  cards: CreditCard[];
  defaultValues?: Partial<Omit<BillFormValues, "dueDate"> & { dueDate?: string }>;
  onSubmit: (data: BillInput | BillUpdate) => void;
  isLoading?: boolean;
}

export function BillForm({ cards, defaultValues, onSubmit, isLoading }: BillFormProps) {
  const form = useForm<BillFormValues>({
    resolver: zodResolver(billSchema),
    defaultValues: {
      cardId: defaultValues?.cardId || undefined,
      amount: defaultValues?.amount || 0,
      dueDate: defaultValues?.dueDate ? new Date(defaultValues.dueDate) : new Date(),
      minimumPayment: defaultValues?.minimumPayment || null,
      notes: defaultValues?.notes || "",
    },
  });

  const handleSubmit = (values: BillFormValues) => {
    onSubmit({
      ...values,
      dueDate: format(values.dueDate, "yyyy-MM-dd"),
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="cardId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Credit Card</FormLabel>
              <Select 
                onValueChange={(val) => field.onChange(Number(val))} 
                defaultValue={field.value?.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a card" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {cards.map(card => (
                    <SelectItem key={card.id} value={card.id.toString()}>
                      {card.bank} {card.name} (..{card.lastFourDigits})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Statement Balance ($)</FormLabel>
                <FormControl>
                  <Input type="number" step="0.01" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="minimumPayment"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Min Payment ($)</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    step="0.01" 
                    placeholder="Optional"
                    {...field} 
                    value={field.value === null ? "" : field.value} 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="dueDate"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Due Date</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={"outline"}
                      className={`w-full pl-3 text-left font-normal ${!field.value && "text-muted-foreground"}`}
                    >
                      {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value}
                    onSelect={field.onChange}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Optional details..." 
                  className="resize-none"
                  {...field} 
                  value={field.value === null ? "" : field.value}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter className="pt-4">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Saving..." : "Save Bill"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
