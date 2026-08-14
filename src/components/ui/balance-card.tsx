"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Sparkline } from "@/components/ui/sparkline";
import { useIsMobile } from "@/hooks/use-mobile";

/**
 * Carte hero "grand nombre" — solde wallet, total collecté du dashboard, etc.
 * Desktop : base visuelle `.balance-card` (globals.css) inchangée (glow de marque, coins
 * généreux, compatible clair/sombre).
 * Mobile (<md) : `.mobile-hero` — même bloc de marque vert émeraude fixe que MobileHeroHeader,
 * pour que ces cartes s'y fondent visuellement en prolongement de l'en-tête.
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
    const isMobile = useIsMobile();

    return (
        <div className={cn(isMobile ? "mobile-hero rounded-3xl" : "balance-card", "relative overflow-hidden p-6 sm:p-8", className)}>
            <div className="relative z-10 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className={cn("text-sm", isMobile ? "text-white/70" : "text-muted-foreground")}>{label}</p>
                    <p className={cn("mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight truncate", isMobile ? "text-white" : "text-foreground")}>
                        {value}
                    </p>
                    {sublabel && <p className={cn("mt-1.5 text-xs", isMobile ? "text-white/60" : "text-muted-foreground")}>{sublabel}</p>}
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
