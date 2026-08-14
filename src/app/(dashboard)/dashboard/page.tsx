"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Building2, Users, Gift, Landmark, Receipt, ArrowUpRight, Building, TrendingUp, PieChart, ListChecks, BarChart3 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { BalanceCard } from "@/components/ui/balance-card";
import { StatTile } from "@/components/ui/stat-tile";
import { TransactionRow } from "@/components/ui/transaction-row";
import { SectionHeader } from "@/components/ui/section-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent, TabsIconList, type TabIconItem } from "@/components/ui/tabs";
import BackButton from "@/components/ui/back-button";
import { CategoryTile } from "@/components/dashboard/category-tile";
import { getDashboardSummary, getMyWallet } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { useIsMobile } from "@/hooks/use-mobile";
import { SuperAdminDashboard, ManagerDashboard, MemberDashboard } from "@/types/interface";
import {
    CollectionsAreaChart,
    DistributionPieChart,
    DistributionBarChart,
    ContributionsGroupedBarChart,
} from "@/components/dashboard/charts";

// Icônes mobiles des tabs de graphiques — mêmes value que les TabsTrigger desktop de chaque
// vue ci-dessous, purement présentation (voir TabsIconList dans components/ui/tabs.tsx).
const superAdminChartTabIcons: TabIconItem[] = [
    { value: "evolution", label: "Évolution", icon: TrendingUp },
    { value: "par-association", label: "Cotisations", icon: PieChart },
    { value: "membres", label: "Membres", icon: Users },
    { value: "statut", label: "Statut", icon: ListChecks },
];
const managerChartTabIcons: TabIconItem[] = [
    { value: "evolution", label: "Évolution", icon: TrendingUp },
    { value: "par-tontine", label: "Cotisations", icon: BarChart3 },
    { value: "membres", label: "Membres", icon: Users },
];
const memberChartTabIcons: TabIconItem[] = [
    { value: "evolution", label: "Versements", icon: TrendingUp },
    { value: "par-tontine", label: "Par tontine", icon: PieChart },
];

export default function DashboardPage() {
    const { data, isLoading } = useQuery({ queryKey: queryKeys.dashboard.summary, queryFn: () => getDashboardSummary() });
    const summary = data?.data;

    if (isLoading || !summary) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-40 w-full rounded-3xl skeleton-shimmer" />
                <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-24 w-full rounded-2xl skeleton-shimmer" />
                    ))}
                </div>
            </div>
        );
    }

    if (summary.role === "SUPER_ADMIN") return <SuperAdminView summary={summary} />;
    if (summary.role === "MANAGER") return <ManagerView summary={summary} />;
    return <MemberView summary={summary} />;
}

function SuperAdminView({ summary }: { summary: SuperAdminDashboard }) {
    const { stats } = summary;
    return (
        <PageTransition className="space-y-6 pb-safe md:pb-0">
            <div className="flex items-center gap-3 stagger-item">
                <BackButton />
                <h1 className="text-2xl font-bold text-foreground">Vue d&apos;ensemble</h1>
            </div>
            <BalanceCard
                className="stagger-item"
                label="Total collecté sur la plateforme"
                value={`${stats.totalCollected.toLocaleString("fr-FR")} F`}
                sublabel="Toutes associations confondues"
            />
            <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 stagger-item">
                <StatTile label="Associations" value={stats.totalAssociations} icon={Building2} />
                <StatTile label="Tontines" value={stats.totalGroups} icon={Landmark} />
                <StatTile label="Tontines actives" value={stats.activeGroups} icon={Gift} tone="positive" />
                <StatTile label="Membres" value={stats.totalMembers} icon={Users} />
            </div>

            <Card className="stagger-item">
                <CardHeader>
                    <CardTitle className="text-base">Statistiques de la plateforme</CardTitle>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="evolution">
                        <TabsIconList items={superAdminChartTabIcons} />
                        <TabsList className="hidden md:flex">
                            <TabsTrigger value="evolution">Évolution</TabsTrigger>
                            <TabsTrigger value="par-association">Cotisations / association</TabsTrigger>
                            <TabsTrigger value="membres">Membres / association</TabsTrigger>
                            <TabsTrigger value="statut">Statut des tontines</TabsTrigger>
                        </TabsList>
                        <TabsContent value="evolution">
                            <CollectionsAreaChart data={summary.charts.collectionsOverTime} />
                        </TabsContent>
                        <TabsContent value="par-association">
                            <DistributionPieChart data={summary.charts.associationsDistribution} />
                        </TabsContent>
                        <TabsContent value="membres">
                            <DistributionBarChart data={summary.charts.membersByAssociation} />
                        </TabsContent>
                        <TabsContent value="statut">
                            <DistributionPieChart data={summary.charts.tontinesStatus} />
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
        </PageTransition>
    );
}

function ManagerView({ summary }: { summary: ManagerDashboard }) {
    const { stats, groups } = summary;
    return (
        <PageTransition className="space-y-6 pb-safe md:pb-0">
            <div className="flex items-center gap-3 stagger-item">
                <BackButton />
                <h1 className="text-2xl font-bold text-foreground">Vue d&apos;ensemble</h1>
            </div>
            <BalanceCard
                className="stagger-item"
                label="Cotisations reçues"
                value={`${stats.cotisationsRecues.toLocaleString("fr-FR")} F`}
                sublabel={`${stats.cotisationsAttendues.toLocaleString("fr-FR")} F attendues au total sur les tours en cours`}
            />
            <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-3 stagger-item">
                <StatTile label="Tontines actives" value={stats.activeTontines} icon={Landmark} />
                <StatTile label="Membres" value={stats.totalMembers} icon={Users} />
                <StatTile label="Cagnottes à distribuer" value={stats.cagnottesADistribuer} icon={Gift} tone={stats.cagnottesADistribuer > 0 ? "positive" : "default"} />
            </div>

            <div className="stagger-item">
                <SectionHeader title="Mes tontines" />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {groups.map((g) => (
                        <Link key={g.id} href={`/groups/${g.id}/rounds`} className="rounded-2xl border border-border bg-card/50 p-4 hover-lift block">
                            <p className="font-bold text-foreground">{g.name}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                                {g.memberCount} membre{g.memberCount > 1 ? "s" : ""} · {g.openRounds} round{g.openRounds > 1 ? "s" : ""} en cours
                            </p>
                        </Link>
                    ))}
                    {groups.length === 0 && <p className="text-sm text-muted-foreground">Aucune tontine pour l&apos;instant.</p>}
                </div>
            </div>

            {groups.length > 0 && (
                <Card className="stagger-item">
                    <CardHeader>
                        <CardTitle className="text-base">Statistiques</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue="evolution">
                            <TabsIconList items={managerChartTabIcons} />
                            <TabsList className="hidden md:flex">
                                <TabsTrigger value="evolution">Évolution</TabsTrigger>
                                <TabsTrigger value="par-tontine">Cotisations / tontine</TabsTrigger>
                                <TabsTrigger value="membres">Membres / tontine</TabsTrigger>
                            </TabsList>
                            <TabsContent value="evolution">
                                <CollectionsAreaChart data={summary.charts.collectionsOverTime} />
                            </TabsContent>
                            <TabsContent value="par-tontine">
                                <ContributionsGroupedBarChart data={summary.charts.contributionsByTontine} />
                            </TabsContent>
                            <TabsContent value="membres">
                                <DistributionBarChart data={summary.charts.membersByTontine} />
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
            )}
        </PageTransition>
    );
}

const quickActions = [
    { label: "Mon wallet", href: "/wallet", icon: ArrowUpRight, bg: "bg-primary/10 text-primary" },
    { label: "Mes cagnottes", href: "/payouts", icon: Gift, bg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
    { label: "Cotisations", href: "/payments", icon: Receipt, bg: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
    { label: "Associations", href: "/associations", icon: Building, bg: "bg-purple-500/10 text-purple-600 dark:text-purple-400" },
];

function MemberView({ summary }: { summary: MemberDashboard }) {
    const isMobile = useIsMobile();

    // Solde wallet — uniquement pour le hero mobile (voir plus bas) ; le dashboard desktop n'a
    // jamais affiché de solde ici (c'est le rôle de /wallet), on ne l'y ajoute pas non plus.
    const { data: walletData } = useQuery({
        queryKey: queryKeys.wallet.mine,
        queryFn: () => getMyWallet(),
        enabled: isMobile,
    });
    const wallet = walletData?.data;

    return (
        <PageTransition className="space-y-8 pb-safe md:pb-0">
            <div className="hidden items-center gap-3 stagger-item md:flex">
                <BackButton />
                <h1 className="text-2xl font-bold text-foreground">Mon espace</h1>
            </div>

            {/* Hero solde — mobile uniquement, prolonge visuellement MobileHeroHeader (même
                dégradé vert via BalanceCard en isMobile). */}
            <div className="md:hidden stagger-item">
                {wallet ? (
                    <BalanceCard label="Solde net" value={`${wallet.balance >= 0 ? "+" : ""}${wallet.balance.toLocaleString("fr-FR")} F`} sublabel="Toutes tontines confondues" />
                ) : (
                    <Skeleton className="h-32 w-full rounded-3xl skeleton-shimmer" />
                )}
            </div>

            {/* Grille d'actions rapides — mobile : tuiles "Categories" (voir CategoryTile) ;
                desktop : rendu original en icônes rondes, strictement inchangé. */}
            <div className="grid grid-cols-4 gap-3 stagger-item md:hidden">
                {quickActions.map((a) => (
                    <CategoryTile key={a.label} label={a.label} href={a.href} icon={a.icon} />
                ))}
            </div>
            <div className="hidden grid-cols-4 gap-3 stagger-item md:grid">
                {quickActions.map((a) => (
                    <Link key={a.label} href={a.href} className="flex flex-col items-center gap-2 text-center active:scale-95 transition-transform">
                        <div className={`h-14 w-14 rounded-full flex items-center justify-center ${a.bg}`}>
                            <a.icon className="h-6 w-6" />
                        </div>
                        <span className="text-xs font-medium text-foreground">{a.label}</span>
                    </Link>
                ))}
            </div>

            {summary.openContributions.length > 0 && (
                <div className="stagger-item">
                    <SectionHeader title="Prochaines cotisations" />

                    {/* Mobile : cartes façon "deals" horizontales, avec barre de progression. */}
                    <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:hidden">
                        {summary.openContributions.map((c) => {
                            const pct = c.amountDue > 0 ? Math.min(100, Math.round((c.amountPaid / c.amountDue) * 100)) : 0;
                            return (
                                <div key={c.id} className="w-[78%] max-w-xs shrink-0 snap-start rounded-3xl border border-border bg-card p-5 shadow-sm shadow-black/5">
                                    <p className="truncate font-bold text-foreground">{c.round.group.name}</p>
                                    <p className="text-xs text-muted-foreground">Round {c.round.roundNumber} · Cotisation</p>
                                    <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                                        <div>
                                            <p className="text-muted-foreground">Payé</p>
                                            <p className="font-bold text-foreground">{c.amountPaid.toLocaleString("fr-FR")} F</p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">Restant</p>
                                            <p className="font-bold text-foreground">{(c.amountDue - c.amountPaid).toLocaleString("fr-FR")} F</p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">Échéance</p>
                                            <p className="font-bold text-foreground">
                                                {new Date(c.round.scheduledDate).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                                        <div className="h-full rounded-full bg-gradient-to-r from-lime-400 to-emerald-500" style={{ width: `${pct}%` }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Desktop : liste verticale originale, inchangée. */}
                    <div className="hidden space-y-2 md:block">
                        {summary.openContributions.map((c) => (
                            <div key={c.id} className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5 flex items-center justify-between hover-lift">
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
                <div className="stagger-item">
                    <SectionHeader title="Derniers versements" action={{ label: "Voir tout", href: "/wallet" }} />
                    <div className="rounded-2xl border border-border divide-y divide-border overflow-hidden">
                        {summary.recentPayments.map((p) => (
                            <TransactionRow key={p.id} icon={Receipt} title="Cotisation" amount={p.totalAmount} date={p.paidAt} direction="out" />
                        ))}
                    </div>
                </div>
            )}

            {summary.openContributions.length === 0 && summary.recentPayments.length === 0 && (
                <p className="text-sm text-muted-foreground stagger-item">Vous n&apos;avez pas encore rejoint de tontine.</p>
            )}

            {summary.charts.paymentsOverTime.some((p) => p.amount > 0) && (
                <Card className="stagger-item">
                    <CardHeader>
                        <CardTitle className="text-base">Mon activité</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {summary.charts.contributionsByTontine.length > 1 ? (
                            <Tabs defaultValue="evolution">
                                <TabsIconList items={memberChartTabIcons} />
                                <TabsList className="hidden md:flex">
                                    <TabsTrigger value="evolution">Mes versements</TabsTrigger>
                                    <TabsTrigger value="par-tontine">Par tontine</TabsTrigger>
                                </TabsList>
                                <TabsContent value="evolution">
                                    <CollectionsAreaChart data={summary.charts.paymentsOverTime} />
                                </TabsContent>
                                <TabsContent value="par-tontine">
                                    <DistributionPieChart data={summary.charts.contributionsByTontine} />
                                </TabsContent>
                            </Tabs>
                        ) : (
                            <CollectionsAreaChart data={summary.charts.paymentsOverTime} />
                        )}
                    </CardContent>
                </Card>
            )}
        </PageTransition>
    );
}
