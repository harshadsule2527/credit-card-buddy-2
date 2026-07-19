import type { CreditCard } from "@workspace/api-client-react/api.schemas";

// Maps a hex color to a pleasing gradient pair
function getGradient(color: string | null | undefined): { from: string; via: string } {
  const presets: Record<string, { from: string; via: string }> = {
    "#6366f1": { from: "#4338ca", via: "#7c3aed" },
    "#8b5cf6": { from: "#6d28d9", via: "#a855f7" },
    "#ec4899": { from: "#be185d", via: "#f472b6" },
    "#f43f5e": { from: "#be123c", via: "#fb7185" },
    "#f97316": { from: "#c2410c", via: "#fb923c" },
    "#eab308": { from: "#a16207", via: "#facc15" },
    "#22c55e": { from: "#15803d", via: "#4ade80" },
    "#06b6d4": { from: "#0e7490", via: "#22d3ee" },
    "#0ea5e9": { from: "#0369a1", via: "#38bdf8" },
    "#64748b": { from: "#334155", via: "#94a3b8" },
  };
  if (color && presets[color]) return presets[color];
  return { from: "#3730a3", via: "#6d28d9" }; // default indigo-violet
}

interface CreditCardVisualProps {
  card: CreditCard;
  className?: string;
}

export function CreditCardVisual({ card, className = "" }: CreditCardVisualProps) {
  const gradient = getGradient(card.color);

  return (
    <div
      className={`relative rounded-2xl p-5 text-white shadow-xl overflow-hidden select-none ${className}`}
      style={{
        background: `linear-gradient(135deg, ${gradient.from} 0%, ${gradient.via} 100%)`,
        minHeight: "160px",
      }}
    >
      {/* Background pattern */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "radial-gradient(circle at 80% 20%, white 0%, transparent 50%), radial-gradient(circle at 20% 80%, white 0%, transparent 40%)",
        }}
      />

      {/* Top row: Bank + Network placeholder */}
      <div className="relative flex items-start justify-between mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest opacity-75">{card.bank}</p>
          <p className="text-sm font-bold mt-0.5">{card.name}</p>
        </div>
        {/* Chip */}
        <div className="flex flex-col gap-0.5">
          <div className="w-8 h-6 rounded bg-yellow-300/80 border border-yellow-200/50 flex items-center justify-center">
            <div className="w-5 h-4 rounded-sm border border-yellow-400/50 grid grid-cols-2 gap-px p-0.5">
              <div className="bg-yellow-500/60 rounded-[1px]" />
              <div className="bg-yellow-500/60 rounded-[1px]" />
              <div className="bg-yellow-500/60 rounded-[1px]" />
              <div className="bg-yellow-500/60 rounded-[1px]" />
            </div>
          </div>
        </div>
      </div>

      {/* Card Number */}
      <div className="relative mb-4">
        <p className="font-mono text-base tracking-[0.25em] opacity-90">
          •••• •••• •••• {card.lastFourDigits}
        </p>
      </div>

      {/* Bottom row */}
      <div className="relative flex items-end justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-wider opacity-60 mb-0.5">Payment Due</p>
          <p className="text-sm font-semibold">Day {card.dueDayOfMonth}</p>
        </div>
        {card.creditLimit && (
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider opacity-60 mb-0.5">Credit Limit</p>
            <p className="text-sm font-semibold">
              {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(card.creditLimit)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
