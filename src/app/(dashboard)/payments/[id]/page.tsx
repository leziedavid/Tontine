"use client";

import type { ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getPayment } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";

export default function PaymentReceiptPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const { data, isLoading } = useQuery({ queryKey: queryKeys.payments.detail(params.id), queryFn: () => getPayment(params.id) });
    const payment = data?.data;

    if (isLoading) {
        return (
            <div className="max-w-md mx-auto space-y-4">
                <Skeleton className="h-8 w-32 skeleton-shimmer" />
                <Skeleton className="h-64 w-full skeleton-shimmer" />
            </div>
        );
    }

    if (!payment) return null;

    return (
        <div className="max-w-md mx-auto space-y-6">
            <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-1 -ml-2">
                <ArrowLeft className="h-4 w-4" />
                Retour
            </Button>

            <div className="text-center space-y-1">
                <p className="text-3xl font-extrabold text-foreground">{payment.totalAmount.toLocaleString("fr-FR")} F</p>
                <p className="text-sm text-muted-foreground">Versement enregistré par {payment.recordedBy.fullName}</p>
            </div>

            <div className="rounded-xl border border-border bg-card/50 divide-y divide-border overflow-hidden">
                <Row label="Cotisation" value={`${payment.amountCotisation.toLocaleString("fr-FR")} F`} />
                {payment.amountFee > 0 && <Row label="Frais" value={`${payment.amountFee.toLocaleString("fr-FR")} F`} />}
                <Row
                    label="Statut"
                    value={
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="h-4 w-4" /> Effectué
                        </span>
                    }
                />
                <Row label="Date et heure" value={new Date(payment.paidAt).toLocaleString("fr-FR")} />
                {payment.note && <Row label="Note" value={payment.note} />}
                <Row label="ID de transaction" value={<span className="text-xs font-mono">{payment.id}</span>} />
            </div>
        </div>
    );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex items-center justify-between px-5 py-3.5 text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-semibold text-foreground text-right">{value}</span>
        </div>
    );
}
