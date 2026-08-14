"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import SidebarContent, { NavItem } from "@/components/layout/SidebarContent";
import NotificationBell from "@/components/layout/NotificationBell";
import MobileHeroHeader from "@/components/layout/MobileHeroHeader";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import ThemeToggle from "@/components/ui/theme-toggle";
import { getUserName } from "@/lib/auth";

interface DashboardShellProps {
    children: React.ReactNode;
    navItems: NavItem[];
}

/**
 * Coque du tableau de bord : sidebar fixe 260px + header discret desktop, en-tête "hero" +
 * bottom nav flottante mobile — les deux partagent `SidebarContent` pour le panneau "Plus"
 * mobile (jamais de nav dupliquée/divergente entre les deux formats). Porté depuis le pattern
 * `in-seach/src/app/admin/layout.tsx`, simplifié (pas de menu dynamique).
 */
export default function DashboardShell({ children, navItems }: DashboardShellProps) {
    const pathname = usePathname();
    const [open, setOpen] = React.useState(false);

    return (
        <div className="min-h-screen bg-background text-foreground flex">
            {/* ── Desktop — sidebar fixe 260px ───────────────────────── */}
            <aside className="hidden md:flex w-[260px] shrink-0 flex-col border-r border-border bg-card/40">
                <div className="px-4 py-5 border-b border-border">
                    <span className="text-lg font-bold text-foreground">Tontine</span>
                    <p className="text-xs text-muted-foreground mt-0.5">{getUserName() || "Mon espace"}</p>
                </div>
                <SidebarContent items={navItems} pathname={pathname} />
            </aside>

            {/* ── Zone principale ─────────────────────────────────────── */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Desktop uniquement — mobile a son propre en-tête "hero" ci-dessous. */}
                <header className="hidden md:flex h-16 shrink-0 items-center justify-end px-6 border-b border-border">
                    <div className="flex items-center gap-2">
                        <ThemeToggle />
                        <NotificationBell />
                    </div>
                </header>

                <MobileHeroHeader name={getUserName() || "Mon espace"} className="md:hidden" />

                <main className="flex-1 p-4 pb-28 md:p-6 md:pb-6">
                    <div className="mx-auto w-full max-w-3xl md:max-w-5xl">{children}</div>
                </main>
            </div>

            {/* ── Mobile — bottom nav flottante ───────────────────────── */}
            <MobileBottomNav items={navItems} pathname={pathname} onMore={() => setOpen(true)} className="md:hidden" />

            {/* ── Mobile — panneau plein écran ("Plus") ───────────────── */}
            <AnimatePresence>
                {open && (
                    <>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-[60] bg-black/30 md:hidden" />
                        <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 28, stiffness: 300 }} className="fixed inset-0 z-[61] bg-background md:hidden flex flex-col pt-safe">
                            <div className="flex items-center justify-between px-4 pt-6 pb-2">
                                <span className="text-lg font-bold text-foreground">Tontine</span>
                                <button onClick={() => setOpen(false)} aria-label="Fermer le menu" className="p-2 rounded-full hover:bg-muted active:scale-90 transition-all">
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                            <SidebarContent items={navItems} pathname={pathname} onNavigate={() => setOpen(false)} className="pb-safe" />
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}
