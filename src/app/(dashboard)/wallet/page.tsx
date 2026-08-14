"use client";

import { useQuery } from "@tanstack/react-query";
import { Gift, ArrowUpRight, Receipt, Percent, History as HistoryIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { BalanceCard } from "@/components/ui/balance-card";
import { StatTile } from "@/components/ui/stat-tile";
import { TransactionRow } from "@/components/ui/transaction-row";
import { SectionHeader } from "@/components/ui/section-header";
import { TablePagination } from "@/components/ui/table/Pagination";
import { PageTransition } from "@/components/ui/page-transition";
import BackButton from "@/components/ui/back-button";
import { getMyWallet, getMyWalletTransactions } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { usePaginationParams } from "@/hooks/usePaginationParams";

const PAGE_SIZE = 10;

export default function WalletPage() {
    const { page, setPage } = usePaginationParams();

    const { data: walletData, isLoading: walletLoading } = useQuery({
        queryKey: queryKeys.wallet.mine,
        queryFn: () => getMyWallet(),
    });
    const wallet = walletData?.data;

    const { data: txData, isLoading: txLoading } = useQuery({
        queryKey: [...queryKeys.wallet.mineTransactions, page],
        queryFn: () => getMyWalletTransactions({ page, limit: PAGE_SIZE }),
    });
    const transactions = txData?.data?.data ?? [];
    const total = txData?.data?.total ?? 0;
    const totalPages = txData?.data?.totalPages ?? 1;

    return (
        <PageTransition className="space-y-6 pb-safe md:pb-0">
            <div className="flex items-center gap-3 stagger-item">
                <BackButton />
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Mon wallet</h1>
                    <p className="text-sm text-muted-foreground">Vos mouvements financiers depuis votre adhésion aux tontines.</p>
                </div>
            </div>

            {walletLoading || !wallet ? (
                <Skeleton className="h-40 w-full rounded-3xl skeleton-shimmer stagger-item" />
            ) : (
                <BalanceCard
                    className="stagger-item"
                    label="Solde net"
                    value={`${wallet.balance >= 0 ? "+" : ""}${wallet.balance.toLocaleString("fr-FR")} F`}
                    sublabel="Reçu en cagnottes moins versé en cotisations, toutes tontines confondues"
                />
            )}

            {walletLoading || !wallet ? (
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-24 w-full rounded-2xl skeleton-shimmer" />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 stagger-item">
                    <StatTile label="Total reçu" value={`${wallet.totalRecu.toLocaleString("fr-FR")} F`} icon={Gift} tone="positive" />
                    <StatTile label="Total versé" value={`${wallet.totalVerse.toLocaleString("fr-FR")} F`} icon={ArrowUpRight} />
                    <StatTile label="Cotisations payées" value={`${wallet.cotisationsPayees.toLocaleString("fr-FR")} F`} icon={Receipt} />
                    <StatTile label="Frais payés" value={`${wallet.fraisPayes.toLocaleString("fr-FR")} F`} icon={Percent} />
                </div>
            )}

            <div className="stagger-item">
                <SectionHeader title="Historique" />
                {txLoading ? (
                    <div className="space-y-2">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-16 w-full rounded-2xl skeleton-shimmer" />
                        ))}
                    </div>
                ) : transactions.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
                        <HistoryIcon className="h-8 w-8 mx-auto mb-2 opacity-40" />
                        Aucune transaction pour l&apos;instant.
                    </div>
                ) : (
                    <div className="rounded-2xl border border-border divide-y divide-border overflow-hidden">
                        {transactions.map((t) => (
                            <TransactionRow
                                key={t.id}
                                icon={t.type === "IN" ? Gift : ArrowUpRight}
                                title={t.type === "IN" ? `Cagnotte reçue — ${t.groupName}` : `Cotisation — ${t.groupName}`}
                                subtitle={t.note ?? undefined}
                                amount={t.amount}
                                date={t.date}
                                direction={t.type === "IN" ? "in" : "out"}
                            />
                        ))}
                    </div>
                )}
                <TablePagination page={page} limit={PAGE_SIZE} total={total} totalPages={totalPages} onPageChange={setPage} />
            </div>
        </PageTransition>
    );
}
