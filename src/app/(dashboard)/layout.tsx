"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Building2, ShieldCheck, Wallet, PiggyBank, Gift, Bell, Settings } from "lucide-react";
import { isAuthenticated } from "@/lib/auth";
import { useAuthStore } from "@/store/authStore";
import DashboardShell from "@/components/layout/DashboardShell";
import { Skeleton } from "@/components/ui/skeleton";
import { InstallPWA } from "@/components/pwa/InstallPWA";
import { useGeolocationSync } from "@/hooks/useGeolocationSync";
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
    // paiements, pas via un écran de gestion). Le SUPER_ADMIN, lui, ne gère jamais le
    // fonctionnement interne d'une tontine — il obtient "Administration" à la place
    // (supervision plateforme uniquement, voir /admin).
    const isSuperAdmin = useAuthStore((s) => s.user?.role) === "SUPER_ADMIN";
    const hasManagementRole = Object.values(associationRoles).some((r) => r === "PRESIDENT" || r === "GESTIONNAIRE");

    const navItems: NavItem[] = [
        { label: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard },
        { label: "Mon wallet", href: "/wallet", icon: PiggyBank },
        ...(isSuperAdmin ? [{ label: "Administration", href: "/admin", icon: ShieldCheck }] : []),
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

    // Ne démarre qu'une fois l'utilisateur authentifié confirmé (checked) — jamais avant,
    // pour ne pas déclencher le prompt navigateur pendant la redirection vers /auth/login.
    useGeolocationSync(checked);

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

    return (
        <DashboardShell navItems={navItems}>
            {children}
            <InstallPWA />
        </DashboardShell>
    );
}
