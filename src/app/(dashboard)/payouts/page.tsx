"use client";

import { useQuery } from "@tanstack/react-query";
import { Gift, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { TablePagination } from "@/components/ui/table/Pagination";
import { PageTransition } from "@/components/ui/page-transition";
import BackButton from "@/components/ui/back-button";
import { getMyPayouts } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { usePaginationParams } from "@/hooks/usePaginationParams";

const PAGE_SIZE = 10;

export default function PayoutsPage() {
    const { page, setPage } = usePaginationParams();
    const { data, isLoading } = useQuery({
        queryKey: queryKeys.payouts.list({ mine: true, page }),
        queryFn: () => getMyPayouts({ page, limit: PAGE_SIZE }),
    });
    const payouts = data?.data?.data ?? [];
    const total = data?.data?.total ?? 0;
    const totalPages = data?.data?.totalPages ?? 1;

    return (
        <PageTransition className="space-y-6">
            <div className="flex items-center gap-3 stagger-item">
                <BackButton />
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Mes cagnottes</h1>
                    <p className="text-sm text-muted-foreground">Cagnottes reçues et à venir dans vos tontines.</p>
                </div>
            </div>

            {isLoading ? (
                <div className="grid gap-3 sm:grid-cols-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-24 w-full rounded-2xl skeleton-shimmer" />
                    ))}
                </div>
            ) : payouts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground stagger-item">
                    <Gift className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Aucune cagnotte pour l&apos;instant.
                </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2 stagger-item">
                    {payouts.map((p) => (
                        <div key={p.id} className="rounded-2xl border border-border bg-card/50 p-4 hover-lift">
                            <div className="flex items-center gap-3">
                                <div
                                    className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${
                                        p.paidOut ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-primary/10 text-primary"
                                    }`}
                                >
                                    <Gift className="h-5 w-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xl font-extrabold text-foreground">{p.amount.toLocaleString("fr-FR")} F</p>
                                    <p className="text-xs text-muted-foreground truncate">
                                        Attribuée le {new Date(p.createdAt).toLocaleDateString("fr-FR")}
                                        {p.paidOutAt && ` · Versée le ${new Date(p.paidOutAt).toLocaleDateString("fr-FR")}`}
                                    </p>
                                </div>
                                <Badge variant={p.paidOut ? "default" : "secondary"} className="gap-1 shrink-0">
                                    {p.paidOut && <CheckCircle2 className="h-3 w-3" />}
                                    {p.paidOut ? "Versée" : "En attente"}
                                </Badge>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <TablePagination page={page} limit={PAGE_SIZE} total={total} totalPages={totalPages} onPageChange={setPage} />
        </PageTransition>
    );
}
