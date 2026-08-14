import type { ElementType } from "react";
import { cn } from "@/lib/utils";

const toneClass: Record<"default" | "positive" | "negative", string> = {
    default: "bg-primary/10 text-primary",
    positive: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    negative: "bg-destructive/10 text-destructive",
};

/**
 * Tuile stat générique (icône + valeur + label) — remplace les `StatCard` dupliquées
 * localement dans plusieurs pages par un composant partagé unique.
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
    return (
        <div className={cn("rounded-2xl border border-border bg-card/50 p-4 sm:p-5 flex items-center gap-3 sm:gap-4 hover-lift", className)}>
            <div className={cn("h-10 w-10 rounded-full flex items-center justify-center shrink-0", toneClass[tone])}>
                <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
                <p className="text-xl font-extrabold text-foreground truncate">{value}</p>
                <p className="text-xs text-muted-foreground truncate">{label}</p>
            </div>
        </div>
    );
}
