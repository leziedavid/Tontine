"use client";

import type { ElementType } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Building2, Users, Wallet, Gift, Landmark, Coins, Receipt, History } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboardSummary } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { SuperAdminDashboard, ManagerDashboard, MemberDashboard } from "@/types/interface";

export default function DashboardPage() {
    const { data, isLoading } = useQuery({ queryKey: queryKeys.dashboard.summary, queryFn: () => getDashboardSummary() });
    const summary = data?.data;

    if (isLoading || !summary) {
        return (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-28 w-full skeleton-shimmer" />
                ))}
            </div>
        );
    }

    if (summary.role === "SUPER_ADMIN") return <SuperAdminView summary={summary} />;
    if (summary.role === "MANAGER") return <ManagerView summary={summary} />;
    return <MemberView summary={summary} />;
}

function StatCard({ label, value, icon: Icon }: { label: string; value: string | number; icon: ElementType }) {
    return (
        <div className="rounded-xl border border-border bg-card/50 p-5 flex items-center gap-4 hover-lift">
            <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Icon className="h-5 w-5" />
            </div>
            <div>
                <p className="text-xl font-extrabold text-foreground">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
            </div>
        </div>
    );
}

function SuperAdminView({ summary }: { summary: SuperAdminDashboard }) {
    const { stats } = summary;
    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-foreground">Vue d&apos;ensemble</h1>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard label="Associations" value={stats.totalAssociations} icon={Building2} />
                <StatCard label="Tontines" value={stats.totalGroups} icon={Landmark} />
                <StatCard label="Tontines actives" value={stats.activeGroups} icon={Gift} />
                <StatCard label="Membres" value={stats.totalMembers} icon={Users} />
                <StatCard label="Total collecté" value={`${stats.totalCollected.toLocaleString("fr-FR")} F`} icon={Coins} />
            </div>
        </div>
    );
}

function ManagerView({ summary }: { summary: ManagerDashboard }) {
    const { stats, groups } = summary;
    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-foreground">Vue d&apos;ensemble</h1>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard label="Tontines actives" value={stats.activeTontines} icon={Landmark} />
                <StatCard label="Membres" value={stats.totalMembers} icon={Users} />
                <StatCard label="Cotisations attendues" value={`${stats.cotisationsAttendues.toLocaleString("fr-FR")} F`} icon={Receipt} />
                <StatCard label="Cotisations reçues" value={`${stats.cotisationsRecues.toLocaleString("fr-FR")} F`} icon={Wallet} />
                <StatCard label="Cagnottes à distribuer" value={stats.cagnottesADistribuer} icon={Gift} />
            </div>

            <div>
                <h2 className="text-lg font-bold text-foreground mb-3">Mes tontines</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {groups.map((g) => (
                        <Link key={g.id} href={`/groups/${g.id}/rounds`} className="rounded-xl border border-border bg-card/50 p-4 hover-lift block">
                            <p className="font-bold text-foreground">{g.name}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                                {g.memberCount} membre{g.memberCount > 1 ? "s" : ""} · {g.openRounds} round{g.openRounds > 1 ? "s" : ""} en cours
                            </p>
                        </Link>
                    ))}
                    {groups.length === 0 && <p className="text-sm text-muted-foreground">Aucune tontine pour l&apos;instant.</p>}
                </div>
            </div>
        </div>
    );
}

const quickActions = [
    { label: "Mes cotisations", href: "/payments", icon: Receipt, bg: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
    { label: "Historique", href: "/payments", icon: History, bg: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
    { label: "Mes cagnottes", href: "/payouts", icon: Gift, bg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
    { label: "Associations", href: "/associations", icon: Building2, bg: "bg-purple-500/10 text-purple-600 dark:text-purple-400" },
];

function MemberView({ summary }: { summary: MemberDashboard }) {
    return (
        <div className="space-y-8">
            <h1 className="text-2xl font-bold text-foreground">Mon espace</h1>

            {/* Grille d'actions rapides — inspirée de l'appli wallet mobile fournie en référence */}
            <div className="grid grid-cols-4 gap-3">
                {quickActions.map((a) => (
                    <Link key={a.label} href={a.href} className="flex flex-col items-center gap-2 text-center">
                        <div className={`h-14 w-14 rounded-full flex items-center justify-center ${a.bg}`}>
                            <a.icon className="h-6 w-6" />
                        </div>
                        <span className="text-xs font-medium text-foreground">{a.label}</span>
                    </Link>
                ))}
            </div>

            {summary.openContributions.length > 0 && (
                <div>
                    <h2 className="text-lg font-bold text-foreground mb-3">Prochaines cotisations</h2>
                    <div className="space-y-2">
                        {summary.openContributions.map((c) => (
                            <div key={c.id} className="rounded-lg border border-border bg-card/50 p-4 flex items-center justify-between">
                                <div>
                                    <p className="font-semibold text-foreground">{c.round.group.name}</p>
                                    <p className="text-xs text-muted-foreground">Round {c.round.roundNumber} · {new Date(c.round.scheduledDate).toLocaleDateString("fr-FR")}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm font-bold text-foreground">{c.amountPaid.toLocaleString("fr-FR")} / {c.amountDue.toLocaleString("fr-FR")} F</p>
                                    <p className="text-xs text-muted-foreground">Reste {(c.amountDue - c.amountPaid).toLocaleString("fr-FR")} F</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {summary.recentPayments.length > 0 && (
                <div>
                    <h2 className="text-lg font-bold text-foreground mb-3">Derniers versements</h2>
                    <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
                        {summary.recentPayments.map((p) => (
                            <div key={p.id} className="flex items-center justify-between px-4 py-3">
                                <span className="text-sm text-muted-foreground">{new Date(p.paidAt).toLocaleDateString("fr-FR")}</span>
                                <span className="text-sm font-bold text-primary">+{p.totalAmount.toLocaleString("fr-FR")} F</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {summary.openContributions.length === 0 && summary.recentPayments.length === 0 && (
                <p className="text-sm text-muted-foreground">Vous n&apos;avez pas encore rejoint de tontine.</p>
            )}
        </div>
    );
}
