import { Badge } from "@/components/ui/badge";
import { BillStatus } from "@workspace/api-client-react/api.schemas";
import { AlertCircle, CheckCircle2, Clock } from "lucide-react";

export function BillStatusBadge({ status, className }: { status: BillStatus; className?: string }) {
  if (status === "paid") {
    return (
      <Badge variant="outline" className={`bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 pr-2.5 ${className}`}>
        <CheckCircle2 className="h-3 w-3" />
        Paid
      </Badge>
    );
  }
  
  if (status === "overdue") {
    return (
      <Badge variant="destructive" className={`gap-1 pr-2.5 shadow-sm animate-in fade-in ${className}`}>
        <AlertCircle className="h-3 w-3" />
        Overdue
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className={`bg-secondary text-secondary-foreground gap-1 pr-2.5 ${className}`}>
      <Clock className="h-3 w-3 opacity-70" />
      Pending
    </Badge>
  );
}
