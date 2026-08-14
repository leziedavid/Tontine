"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Receipt } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { TransactionRow } from "@/components/ui/transaction-row";
import { TablePagination } from "@/components/ui/table/Pagination";
import { PageTransition } from "@/components/ui/page-transition";
import BackButton from "@/components/ui/back-button";
import { getMyPayments } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { usePaginationParams } from "@/hooks/usePaginationParams";

const PAGE_SIZE = 10;

export default function PaymentsPage() {
    const router = useRouter();
    const { page, setPage } = usePaginationParams();
    const { data, isLoading } = useQuery({
        queryKey: queryKeys.payments.list({ mine: true, page }),
        queryFn: () => getMyPayments({ page, limit: PAGE_SIZE }),
    });
    const payments = data?.data?.data ?? [];
    const total = data?.data?.total ?? 0;
    const totalPages = data?.data?.totalPages ?? 1;

    return (
        <PageTransition className="space-y-6">
            <div className="flex items-center gap-3 stagger-item">
                <BackButton />
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Mes paiements</h1>
                    <p className="text-sm text-muted-foreground">Historique de vos versements de cotisation.</p>
                </div>
            </div>

            {isLoading ? (
                <div className="space-y-2">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full rounded-2xl skeleton-shimmer" />
                    ))}
                </div>
            ) : payments.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground stagger-item">
                    <Receipt className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Aucun versement enregistré pour l&apos;instant.
                </div>
            ) : (
                <div className="rounded-2xl border border-border divide-y divide-border overflow-hidden stagger-item">
                    {payments.map((p) => (
                        <TransactionRow
                            key={p.id}
                            icon={Receipt}
                            title="Cotisation"
                            amount={p.totalAmount}
                            date={p.paidAt}
                            direction="out"
                            onClick={() => router.push(`/payments/${p.id}`)}
                        />
                    ))}
                </div>
            )}

            <TablePagination page={page} limit={PAGE_SIZE} total={total} totalPages={totalPages} onPageChange={setPage} />
        </PageTransition>
    );
}
