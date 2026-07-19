import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CreditCardInput, CreditCardUpdate } from "@workspace/api-client-react/api.schemas";
import { DialogFooter } from "@/components/ui/dialog";
import { Check } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const COLOR_SWATCHES = [
  { label: "Indigo", value: "#6366f1" },
  { label: "Violet", value: "#8b5cf6" },
  { label: "Pink", value: "#ec4899" },
  { label: "Rose", value: "#f43f5e" },
  { label: "Orange", value: "#f97316" },
  { label: "Amber", value: "#eab308" },
  { label: "Emerald", value: "#22c55e" },
  { label: "Cyan", value: "#06b6d4" },
  { label: "Sky", value: "#0ea5e9" },
  { label: "Slate", value: "#64748b" },
];

const NETWORKS = ["Visa", "Mastercard", "American Express", "RuPay", "Diners Club", "Other"];

const cardSchema = z.object({
  name: z.string().min(1, "Card name is required"),
  bank: z.string().min(1, "Bank name is required"),
  network: z.string().nullable().optional(),
  lastFourDigits: z.string().length(4, "Must be exactly 4 digits").regex(/^\d+$/, "Digits only"),
  creditLimit: z.coerce.number().min(0).nullable().optional(),
  dueDayOfMonth: z.coerce.number().min(1).max(31),
  billingCycleDay: z.coerce.number().min(1).max(31).nullable().optional(),
  minimumPayment: z.coerce.number().min(0).nullable().optional(),
  color: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

type CardFormValues = z.infer<typeof cardSchema>;

interface CardFormProps {
  defaultValues?: Partial<CardFormValues>;
  onSubmit: (data: CreditCardInput | CreditCardUpdate) => void;
  isLoading?: boolean;
}

export function CardForm({ defaultValues, onSubmit, isLoading }: CardFormProps) {
  const form = useForm<CardFormValues>({
    resolver: zodResolver(cardSchema),
    defaultValues: {
      name: defaultValues?.name || "",
      bank: defaultValues?.bank || "",
      network: defaultValues?.network || null,
      lastFourDigits: defaultValues?.lastFourDigits || "",
      creditLimit: defaultValues?.creditLimit || null,
      dueDayOfMonth: defaultValues?.dueDayOfMonth || 1,
      billingCycleDay: defaultValues?.billingCycleDay || null,
      minimumPayment: defaultValues?.minimumPayment || null,
      color: defaultValues?.color || COLOR_SWATCHES[0].value,
      notes: defaultValues?.notes || "",
    },
  });

  const handleSubmit = (values: CardFormValues) => {
    const { network, ...rest } = values;
    // Store network in notes if user set it and notes is empty, otherwise just pass data
    const notes = network
      ? values.notes
        ? `[${network}] ${values.notes}`
        : `[${network}]`
      : values.notes || null;
    onSubmit({ ...rest, notes });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
        {/* Card Name + Bank */}
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="bank"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Bank</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. HDFC, Chase" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Card Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Regalia, Sapphire" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Network + Last 4 */}
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="network"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Card Network</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value || undefined}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select network" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {NETWORKS.map(n => (
                      <SelectItem key={n} value={n}>{n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastFourDigits"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Last 4 Digits</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. 4521" maxLength={4} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Due Day + Billing Cycle */}
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="dueDayOfMonth"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Payment Due Day</FormLabel>
                <FormControl>
                  <Input type="number" min={1} max={31} placeholder="e.g. 15" {...field} />
                </FormControl>
                <FormDescription className="text-xs">Day of month (1–31)</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="billingCycleDay"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Billing Cycle Start</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={1}
                    max={31}
                    placeholder="Optional"
                    {...field}
                    value={field.value === null ? "" : field.value}
                  />
                </FormControl>
                <FormDescription className="text-xs">Day statement is generated</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Credit Limit + Min Payment */}
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="creditLimit"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Credit Limit</FormLabel>
                <FormControl>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                    <Input
                      type="number"
                      className="pl-7"
                      placeholder="Optional"
                      {...field}
                      value={field.value === null ? "" : field.value}
                    />
                  </div>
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
                <FormLabel>Default Min Payment</FormLabel>
                <FormControl>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                    <Input
                      type="number"
                      step="0.01"
                      className="pl-7"
                      placeholder="Optional"
                      {...field}
                      value={field.value === null ? "" : field.value}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Color Swatches */}
        <FormField
          control={form.control}
          name="color"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Card Color</FormLabel>
              <FormControl>
                <div className="flex flex-wrap gap-2 pt-1">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      title={swatch.label}
                      onClick={() => field.onChange(swatch.value)}
                      className="w-8 h-8 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary relative flex items-center justify-center"
                      style={{ backgroundColor: swatch.value, boxShadow: field.value === swatch.value ? `0 0 0 3px white, 0 0 0 5px ${swatch.value}` : "none" }}
                    >
                      {field.value === swatch.value && (
                        <Check className="h-4 w-4 text-white drop-shadow-sm" />
                      )}
                    </button>
                  ))}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Notes */}
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes <span className="text-muted-foreground font-normal">(optional)</span></FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Rewards, cashback details, any reminders..."
                  className="resize-none h-20"
                  {...field}
                  value={field.value === null ? "" : field.value}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter className="pt-2">
          <Button type="submit" disabled={isLoading} className="w-full sm:w-auto">
            {isLoading ? "Saving..." : "Save Card"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
