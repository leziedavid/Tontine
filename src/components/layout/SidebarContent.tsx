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
}

/**
 * Liste de navigation partagée entre la sidebar desktop fixe et le panneau
 * plein écran mobile — volontairement plate (pas de groupes/menus dynamiques,
 * 4 rôles fixes ne le justifient pas ici, contrairement à in-seach).
 */
export default function SidebarContent({ items, pathname, onNavigate }: SidebarContentProps) {
    return (
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto scrollbar-hide">
            {items.map((item) => {
                const isActive = pathname === item.href;
                const ItemIcon = item.icon;
                return (
                    <Link key={item.href} href={item.href} onClick={onNavigate} className={cn("flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius)] text-sm font-medium transition-colors", isActive ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-card")}>
                        <ItemIcon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}
