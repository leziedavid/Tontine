import { cn } from "@/lib/utils";

/**
 * Ligne de tendance minimaliste en SVG pur — pas de dépendance de charting pour un simple
 * trait décoratif dans une BalanceCard (voir choix documenté dans le plan de refonte).
 */
export function Sparkline({ data, className, strokeClassName }: { data: number[]; className?: string; strokeClassName?: string }) {
    if (data.length < 2) return null;

    const width = 100;
    const height = 32;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const points = data.map((v, i) => `${(i / (data.length - 1)) * width},${height - ((v - min) / range) * height}`).join(" ");

    return (
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={cn("overflow-visible", className)}>
            <polyline points={points} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={strokeClassName ?? "stroke-primary"} />
        </svg>
    );
}
