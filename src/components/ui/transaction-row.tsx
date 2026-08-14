import type { ElementType } from "react";
import { cn } from "@/lib/utils";

/**
 * Ligne d'historique partagée entre les wallets, les paiements et les cagnottes — icône
 * colorée par sens (entrée/sortie), montant signé, date. `direction` pilote la couleur
 * sémantique (émeraude = entrée, destructive = sortie), cohérent avec le reste de l'app.
 */
export function TransactionRow({
    icon: Icon,
    title,
    subtitle,
    amount,
    date,
    direction,
    onClick,
    className,
}: {
    icon: ElementType;
    title: string;
    subtitle?: string;
    amount: number;
    date: string | Date;
    direction: "in" | "out";
    onClick?: () => void;
    className?: string;
}) {
    const Wrapper = onClick ? "button" : "div";
    return (
        <Wrapper
            onClick={onClick}
            className={cn(
                "w-full flex items-center gap-3 px-4 py-3 sm:px-5 sm:py-3.5 text-left",
                onClick && "hover:bg-muted/40 transition-colors active:scale-[0.99]",
                className,
            )}
        >
            <div
                className={cn(
                    "h-10 w-10 rounded-full flex items-center justify-center shrink-0",
                    direction === "in" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-destructive/10 text-destructive",
                )}
            >
                <Icon className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{title}</p>
                {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
            </div>
            <div className="text-right shrink-0">
                <p className={cn("text-sm font-bold", direction === "in" ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>
                    {direction === "in" ? "+" : "-"}
                    {amount.toLocaleString("fr-FR")} F
                </p>
                <p className="text-[11px] text-muted-foreground">{new Date(date).toLocaleDateString("fr-FR")}</p>
            </div>
        </Wrapper>
    );
}
