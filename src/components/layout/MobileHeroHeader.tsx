"use client";

import type { ReactNode } from "react";
import ThemeToggle from "@/components/ui/theme-toggle";
import NotificationBell from "@/components/layout/NotificationBell";
import { cn } from "@/lib/utils";

interface MobileHeroHeaderProps {
    name: string;
    /** Contenu additionnel (solde, actions rapides) — seule la page dashboard s'en sert. */
    children?: ReactNode;
    className?: string;
}

const greetingForHour = (hour: number) => (hour < 12 ? "Bonjour" : hour < 18 ? "Bon après-midi" : "Bonsoir");

/**
 * En-tête "hero" mobile — bloc de marque vert émeraude, coins arrondis en bas, persistant sur
 * toutes les pages (voir DashboardShell). `.mobile-hero` (globals.css) reste identique quel que
 * soit le thème clair/sombre de l'app, comme .balance-card. `children` permet à la page
 * dashboard d'y prolonger le solde/les actions rapides pour un rendu "hero" continu.
 */
export default function MobileHeroHeader({ name, children, className }: MobileHeroHeaderProps) {
    const initial = (name || "T").charAt(0).toUpperCase();
    const greeting = greetingForHour(new Date().getHours());

    return (
        <div className={cn("mobile-hero relative overflow-hidden rounded-b-[2rem] px-5 pb-6 pt-safe", className)}>
            <div className="flex items-center justify-between gap-3 pt-5">
                <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/15 text-sm font-bold text-white">
                        {initial}
                    </div>
                    <div className="min-w-0">
                        <p className="text-[11px] leading-tight text-white/70">{greeting}</p>
                        <p className="truncate text-sm font-bold leading-tight text-white">{name}</p>
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    <ThemeToggle tone="onDark" />
                    <NotificationBell tone="onDark" />
                </div>
            </div>
            {children && <div className="mt-5">{children}</div>}
        </div>
    );
}
