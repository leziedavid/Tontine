import Link from "next/link";
import type { ElementType } from "react";

interface CategoryTileProps {
    label: string;
    href: string;
    icon: ElementType;
}

/**
 * Tuile de navigation "Categories" (icône en carré arrondi + libellé) — variante mobile des
 * quickActions du dashboard (icônes en cercle), utilisée uniquement sous md:hidden pour ne
 * jamais changer l'apparence desktop (voir dashboard/page.tsx).
 */
export function CategoryTile({ label, href, icon: Icon }: CategoryTileProps) {
    return (
        <Link href={href} className="flex flex-col items-center gap-2 text-center active:scale-95 transition-transform">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card text-primary shadow-sm shadow-black/5">
                <Icon className="h-6 w-6" />
            </div>
            <span className="text-[11px] font-medium leading-tight text-foreground line-clamp-2">{label}</span>
        </Link>
    );
}
