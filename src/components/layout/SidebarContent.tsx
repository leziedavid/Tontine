"use client";

import Link from "next/link";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NavItem {
    label: string;
    href: string;
    icon: LucideIcon;
}

interface SidebarContentProps {
    items: NavItem[];
    pathname: string;
    onNavigate?: () => void;
    className?: string;
}

/**
 * Liste de navigation partagée entre la sidebar desktop fixe et le panneau
 * plein écran mobile — style icône-cercle repris d'akwaba/Sidebar.tsx (cercle
 * teinté + libellé teinté quand actif, plutôt qu'un fond plein sur toute la
 * ligne), volontairement plate (pas de groupes/menus dynamiques, 4 rôles
 * fixes ne le justifient pas ici, contrairement à in-seach).
 */
export default function SidebarContent({ items, pathname, onNavigate, className }: SidebarContentProps) {
    return (
        <nav className={cn("flex-1 px-2 py-4 space-y-1 overflow-y-auto scrollbar-hide", className)}>
            {items.map((item) => {
                const isActive = pathname === item.href;
                const ItemIcon = item.icon;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        className={cn(
                            "flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-sm font-medium transition-colors active:scale-[0.98]",
                            isActive ? "bg-primary/10" : "hover:bg-muted"
                        )}
                    >
                        <span className={cn("h-9 w-9 shrink-0 rounded-full flex items-center justify-center", isActive ? "bg-primary/15" : "bg-muted")}>
                            <ItemIcon className={cn("h-4 w-4", isActive ? "text-primary" : "text-foreground/70")} />
                        </span>
                        <span className={cn("truncate", isActive ? "text-primary font-semibold" : "text-foreground")}>{item.label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}
