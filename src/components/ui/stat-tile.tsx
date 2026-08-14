"use client";

import type { ElementType } from "react";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

const toneClass: Record<"default" | "positive" | "negative", string> = {
    default: "bg-primary/10 text-primary",
    positive: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    negative: "bg-destructive/10 text-destructive",
};

/**
 * Tuile stat générique (icône + valeur + label) — remplace les `StatCard` dupliquées
 * localement dans plusieurs pages par un composant partagé unique.
 * Mobile : icône en carré arrondi (plutôt que cercle) + carte plus généreuse, même famille
 * visuelle que les tuiles "Categories" du dashboard (voir CategoryTile) sans perdre le chiffre
 * mis en avant qui distingue une stat d'un simple lien de navigation.
 */
export function StatTile({
    label,
    value,
    icon: Icon,
    tone = "default",
    className,
}: {
    label: string;
    value: string | number;
    icon: ElementType;
    tone?: "default" | "positive" | "negative";
    className?: string;
}) {
    const isMobile = useIsMobile();

    return (
        <div
            className={cn(
                "flex items-center gap-3 border border-border bg-card/50 hover-lift sm:gap-4 sm:p-5",
                isMobile ? "rounded-2xl p-4 shadow-sm shadow-black/5" : "rounded-2xl p-4",
                className
            )}
        >
            <div
                className={cn(
                    "flex shrink-0 items-center justify-center",
                    isMobile ? "h-11 w-11 rounded-xl" : "h-10 w-10 rounded-full",
                    toneClass[tone]
                )}
            >
                <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
                <p className="text-xl font-extrabold text-foreground truncate">{value}</p>
                <p className="text-xs text-muted-foreground truncate">{label}</p>
            </div>
        </div>
    );
}
