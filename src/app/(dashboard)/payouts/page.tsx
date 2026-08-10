"use client";

import { useQuery } from "@tanstack/react-query";
import { Gift, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { getMyPayouts } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";

export default function PayoutsPage() {
    const { data, isLoading } = useQuery({ queryKey: queryKeys.payouts.list({ mine: true }), queryFn: () => getMyPayouts() });
    const payouts = data?.data ?? [];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-foreground">Mes cagnottes</h1>
                <p className="text-sm text-muted-foreground">Cagnottes reçues et à venir dans vos tontines.</p>
            </div>

            {isLoading ? (
                <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-20 w-full skeleton-shimmer" />
                    ))}
                </div>
            ) : payouts.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-10 text-center text-muted-foreground">
                    <Gift className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Aucune cagnotte pour l&apos;instant.
                </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                    {payouts.map((p) => (
                        <div key={p.id} className="rounded-xl border border-border bg-card/50 p-4 space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-2xl font-extrabold text-foreground">{p.amount.toLocaleString("fr-FR")} F</span>
                                <Badge variant={p.paidOut ? "default" : "secondary"} className="gap-1">
                                    {p.paidOut && <CheckCircle2 className="h-3 w-3" />}
                                    {p.paidOut ? "Versée" : "En attente"}
                                </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Attribuée le {new Date(p.createdAt).toLocaleDateString("fr-FR")}
                                {p.paidOutAt && ` · Versée le ${new Date(p.paidOutAt).toLocaleDateString("fr-FR")}`}
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
