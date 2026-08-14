"use client";

import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/components/layout/SidebarContent";

// Ordre de priorité pour les 4 icônes visibles directement dans la pilule flottante — les
// items de `navItems` qui ne matchent pas restent accessibles via "Plus" (voir SidebarContent,
// le panneau plein écran existant, réutilisé tel quel — aucun item n'est jamais perdu).
const PREFERRED_HREFS = ["/dashboard", "/wallet", "/payments", "/payouts"];

interface MobileBottomNavProps {
    items: NavItem[];
    pathname: string;
    onMore: () => void;
    className?: string;
}

export default function MobileBottomNav({ items, pathname, onMore, className }: MobileBottomNavProps) {
    const primary = PREFERRED_HREFS.map((href) => items.find((i) => i.href === href)).filter((i): i is NavItem => !!i).slice(0, 4);
    const primaryHrefs = new Set(primary.map((i) => i.href));
    const overflow = items.filter((i) => !primaryHrefs.has(i.href));
    const isOverflowActive = overflow.some((i) => i.href === pathname);

    return (
        <nav
            className={cn("mobile-nav-pill fixed left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full px-2 py-2", className)}
            style={{ bottom: "calc(env(safe-area-inset-bottom) + 1rem)" }}
        >
            {primary.map((item) => {
                const isActive = pathname === item.href;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        aria-label={item.label}
                        className={cn(
                            "flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90",
                            isActive ? "bg-white text-[#0b2119]" : "text-white/55 hover:text-white/85"
                        )}
                    >
                        <item.icon className="h-5 w-5" />
                    </Link>
                );
            })}
            {overflow.length > 0 && (
                <button
                    type="button"
                    onClick={onMore}
                    aria-label="Plus d'options"
                    className={cn(
                        "flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90",
                        isOverflowActive ? "bg-white text-[#0b2119]" : "text-white/55 hover:text-white/85"
                    )}
                >
                    <MoreHorizontal className="h-5 w-5" />
                </button>
            )}
        </nav>
    );
}
