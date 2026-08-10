"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Wallet } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getMyPayments } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";

export default function PaymentsPage() {
    const router = useRouter();
    const { data, isLoading } = useQuery({ queryKey: queryKeys.payments.list({ mine: true }), queryFn: () => getMyPayments() });
    const payments = data?.data ?? [];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-foreground">Mes paiements</h1>
                <p className="text-sm text-muted-foreground">Historique de vos versements de cotisation.</p>
            </div>

            {isLoading ? (
                <div className="space-y-2">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full skeleton-shimmer" />
                    ))}
                </div>
            ) : payments.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-10 text-center text-muted-foreground">
                    <Wallet className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Aucun versement enregistré pour l&apos;instant.
                </div>
            ) : (
                <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
                    {payments.map((p) => (
                        <button
                            key={p.id}
                            onClick={() => router.push(`/payments/${p.id}`)}
                            className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-muted/40 transition-colors"
                        >
                            <div>
                                <p className="text-sm font-bold text-foreground">Cotisation</p>
                                <p className="text-xs text-muted-foreground mt-0.5">{new Date(p.paidAt).toLocaleString("fr-FR")}</p>
                            </div>
                            <span className="text-sm font-bold text-primary">+{p.totalAmount.toLocaleString("fr-FR")} F</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
