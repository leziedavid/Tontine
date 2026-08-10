"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Building2, Wallet, Gift, Bell, Settings } from "lucide-react";
import { isAuthenticated } from "@/lib/auth";
import { useAuthStore } from "@/store/authStore";
import DashboardShell from "@/components/layout/DashboardShell";
import { Skeleton } from "@/components/ui/skeleton";
import type { NavItem } from "@/components/layout/SidebarContent";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const hydrated = useAuthStore((s) => s.hydrated);
    const hydrating = useAuthStore((s) => s.hydrating);
    const hydrate = useAuthStore((s) => s.hydrate);
    const associationRoles = useAuthStore((s) => s.associationRoles);
    const [checked, setChecked] = React.useState(false);

    // "Associations" n'a de sens que pour un utilisateur qui préside ou gère au moins une
    // association/tontine (un simple MEMBRE consulte les siennes via son dashboard/ses
    // paiements, pas via un écran de gestion) — SUPER_ADMIN les voit toutes par défaut.
    const hasManagementRole =
        useAuthStore((s) => s.user?.role) === "SUPER_ADMIN" ||
        Object.values(associationRoles).some((r) => r === "PRESIDENT" || r === "GESTIONNAIRE");

    const navItems: NavItem[] = [
        { label: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard },
        ...(hasManagementRole ? [{ label: "Associations", href: "/associations", icon: Building2 }] : []),
        { label: "Paiements", href: "/payments", icon: Wallet },
        { label: "Cagnottes", href: "/payouts", icon: Gift },
        { label: "Notifications", href: "/notifications", icon: Bell },
        { label: "Paramètres", href: "/settings", icon: Settings },
    ];

    React.useEffect(() => {
        if (!isAuthenticated()) {
            router.replace("/auth/login");
            return;
        }
        setChecked(true);
        if (!hydrated) {
            hydrate();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!checked || hydrating) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-6">
                <div className="w-full max-w-sm space-y-3">
                    <Skeleton className="h-10 w-full skeleton-shimmer" />
                    <Skeleton className="h-24 w-full skeleton-shimmer" />
                    <Skeleton className="h-24 w-full skeleton-shimmer" />
                </div>
            </div>
        );
    }

    return <DashboardShell navItems={navItems}>{children}</DashboardShell>;
}
