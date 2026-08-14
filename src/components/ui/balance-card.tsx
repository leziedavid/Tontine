import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Sparkline } from "@/components/ui/sparkline";

/**
 * Carte hero "grand nombre" — solde wallet, total collecté du dashboard, etc. Base visuelle
 * `.balance-card` (globals.css) : glow de marque, coins généreux, compatible clair/sombre.
 */
export function BalanceCard({
    label,
    value,
    sublabel,
    sparklineData,
    badge,
    actions,
    className,
}: {
    label: string;
    value: string;
    sublabel?: string;
    sparklineData?: number[];
    badge?: ReactNode;
    actions?: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn("balance-card p-6 sm:p-8", className)}>
            <div className="relative z-10 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground truncate">{value}</p>
                    {sublabel && <p className="mt-1.5 text-xs text-muted-foreground">{sublabel}</p>}
                </div>
                {badge && <div className="shrink-0">{badge}</div>}
            </div>
            {sparklineData && sparklineData.length > 1 && (
                <Sparkline data={sparklineData} className="relative z-10 mt-5 h-8 w-full" />
            )}
            {actions && <div className="relative z-10 mt-5 flex flex-wrap gap-2">{actions}</div>}
        </div>
    );
}
