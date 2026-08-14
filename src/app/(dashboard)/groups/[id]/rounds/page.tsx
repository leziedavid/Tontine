"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, CheckCircle2, Gift, Lock, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { TablePagination } from "@/components/ui/table/Pagination";
import { PageTransition } from "@/components/ui/page-transition";
import BackButton from "@/components/ui/back-button";
import { getGroupRounds, getGroup, getGroupMembers, getGroupManagers, getCycles, getCycle, recordPayment, assignPayout, closeRound } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { usePaginationParams } from "@/hooks/usePaginationParams";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuthStore } from "@/store/authStore";
import { RoundStatus, RoundContributionWithMember } from "@/types/interface";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

const statusStyle: Record<RoundStatus, string> = {
    OPEN: "bg-muted text-muted-foreground",
    PARTIALLY_PAID: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
    COMPLETED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    CLOSED: "bg-secondary/15 text-secondary",
};
const statusLabel: Record<RoundStatus, string> = { OPEN: "À payer", PARTIALLY_PAID: "Partiel", COMPLETED: "Complet", CLOSED: "Fermé" };
const beneficiaryModeLabel: Record<string, string> = { MANUAL: "Manuel", AUTOMATIC: "Automatique" };

const paymentSchema = z.object({
    amount: z.number().positive("Le montant doit être positif"),
    note: z.string().optional(),
});
type PaymentValues = z.infer<typeof paymentSchema>;

export default function RoundsGridPage() {
    const params = useParams<{ id: string }>();
    const groupId = params.id;
    const queryClient = useQueryClient();
    const [selectedCell, setSelectedCell] = useState<RoundContributionWithMember | null>(null);

    const { data: groupData } = useQuery({ queryKey: queryKeys.groups.detail(groupId), queryFn: () => getGroup(groupId) });
    const group = groupData?.data;

    // Même logique que groups/[id]/page.tsx : le backend est la vraie barrière, ce gating
    // pilote uniquement l'affichage du bouton de clôture manuelle.
    const associationRoles = useAuthStore((s) => s.associationRoles);
    const currentUser = useAuthStore((s) => s.user);
    const myAssocRole = group ? associationRoles[group.associationId] : undefined;
    const { data: managersData } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "managers", "check"],
        queryFn: () => getGroupManagers(groupId, { limit: 100 }),
        enabled: !!group,
    });
    const isGroupManager = (managersData?.data?.data ?? []).some((m) => m.userId === currentUser?.id);
    const canManageGroup = myAssocRole === "PRESIDENT" || (myAssocRole === "GESTIONNAIRE" && isGroupManager);

    const { data: cyclesData } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "cycles"],
        queryFn: () => getCycles(groupId),
    });
    const latestCycle = cyclesData?.data?.[0];

    const { data: cycleDetailData } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "cycles", latestCycle?.id],
        queryFn: () => getCycle(latestCycle!.id),
        enabled: !!latestCycle && latestCycle.status === "ACTIVE",
    });
    const cycleDetail = cycleDetailData?.data;

    const { data, isLoading } = useQuery({
        queryKey: queryKeys.rounds.list({ groupId }),
        queryFn: () => getGroupRounds(groupId),
        refetchInterval: false,
    });
    const rounds = useMemo(() => (data?.data ?? []).slice().sort((a, b) => a.roundNumber - b.roundNumber), [data]);

    // Lignes de la grille = membres de la tontine, recherchés/paginés côté backend — même
    // endpoint et DTO que l'onglet Membres (GroupMemberSearchDto/groups.service.listMembers),
    // pour ne pas charger tous les membres côté client sur une tontine à grand effectif. Les
    // cellules restent lues depuis `rounds` (déjà chargé en entier, borné par le nb de tours).
    const { page, query, setPage, setQuery } = usePaginationParams();
    const [searchInput, setSearchInput] = useState(query);
    const debouncedSearch = useDebounce(searchInput, 400);
    useEffect(() => {
        if (debouncedSearch !== query) setQuery(debouncedSearch);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);
    useEffect(() => {
        setSearchInput(query);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query]);

    const { data: membersData, isLoading: membersLoading } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "members", page, query],
        queryFn: () => getGroupMembers(groupId, { page, limit: PAGE_SIZE, query: query || undefined }),
    });
    const members = membersData?.data?.data ?? [];
    const membersTotal = membersData?.data?.total ?? 0;
    const membersTotalPages = membersData?.data?.totalPages ?? 1;

    const cellFor = (roundId: string, groupMemberId: string) => rounds.find((r) => r.id === roundId)?.contributions.find((c) => c.groupMemberId === groupMemberId);

    // amount est z.coerce.number() — pas de générique explicite, voir associations/[id]/page.tsx.
    const paymentForm = useForm({ resolver: zodResolver(paymentSchema), defaultValues: { amount: undefined, note: "" } });

    const { mutate: submitPayment, isPending: paymentPending } = useMutation({
        mutationFn: (values: PaymentValues) => recordPayment(selectedCell!.id, values),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success(res.data.remainingCotisation > 0 ? `Versement enregistré — reste ${res.data.remainingCotisation.toLocaleString("fr-FR")} F` : "Cotisation complète !");
                queryClient.invalidateQueries({ queryKey: queryKeys.rounds.list({ groupId }) });
                paymentForm.reset();
                setSelectedCell(null);
            } else if ((res as any).remainingTotal !== undefined) {
                toast.error(`Le montant dépasse le solde restant (${(res as any).remainingTotal.toLocaleString("fr-FR")} F max)`);
            } else {
                toast.error(res.message || "Erreur lors de l'enregistrement");
            }
        },
        onError: (err: any) => {
            // 422 = dépassement du montant restant dû — le backend renvoie le détail dans le corps.
            toast.error(err?.message || "Le montant dépasse le solde restant dû");
        },
    });

    const { mutate: submitAssignPayout, isPending: payoutPending } = useMutation({
        mutationFn: (roundId: string) => assignPayout(groupId, roundId),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success(`Cagnotte de ${res.data.amount.toLocaleString("fr-FR")} F attribuée`);
                queryClient.invalidateQueries({ queryKey: queryKeys.rounds.list({ groupId }) });
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible d'attribuer la cagnotte"),
    });

    const { mutate: submitCloseRound, isPending: closeRoundPending } = useMutation({
        mutationFn: (roundId: string) => closeRound(groupId, roundId),
        onSuccess: (res) => {
            if (res.statusCode === 200) {
                toast.success("Tour clôturé — les soldes impayés ont été reportés sur le tour suivant");
                queryClient.invalidateQueries({ queryKey: queryKeys.rounds.list({ groupId }) });
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de clôturer ce tour"),
    });

    if (isLoading) {
        return (
            <div className="space-y-3">
                <Skeleton className="h-8 w-64 skeleton-shimmer" />
                <Skeleton className="h-96 w-full skeleton-shimmer" />
            </div>
        );
    }

    return (
        <PageTransition className="space-y-4">
            <div className="flex items-center gap-3 stagger-item">
                <BackButton />
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Grille de pointage{group ? ` — ${group.name}` : ""}</h1>
                    <p className="text-sm text-muted-foreground">Cliquez sur une cellule pour enregistrer un versement.</p>
                </div>
            </div>

            {cycleDetail && (
                <div className="flex flex-wrap gap-2 sm:gap-4 rounded-lg border border-border bg-card/50 px-4 py-3 text-sm stagger-item">
                    <span className="text-muted-foreground">
                        Mode <span className="font-semibold text-foreground">{beneficiaryModeLabel[cycleDetail.beneficiaryMode]}</span>
                    </span>
                    <span className="text-muted-foreground">
                        Tours restants <span className="font-semibold text-foreground">{cycleDetail.remainingTours} / {cycleDetail.totalTours}</span>
                    </span>
                    <span className="text-muted-foreground">
                        Fin estimée <span className="font-semibold text-foreground">{new Date(cycleDetail.estimatedEndDate).toLocaleDateString("fr-FR")}</span>
                    </span>
                </div>
            )}

            <div className="relative max-w-sm stagger-item">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Rechercher un membre (nom, téléphone)..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="pl-9"
                />
            </div>

            <div className="overflow-x-auto rounded-md border border-border stagger-item">
                <table className="w-full border-collapse text-sm">
                    <thead>
                        <tr className="bg-card/60">
                            <th className="sticky left-0 z-10 bg-card px-4 py-3 text-left font-semibold text-foreground border-b border-border min-w-[160px]">Membre</th>
                            {rounds.map((round) => (
                                <th key={round.id} className="px-3 py-3 text-center font-semibold text-foreground border-b border-l border-border min-w-[130px]">
                                    <div>Round {round.roundNumber}</div>
                                    <div className="text-[10px] font-normal text-muted-foreground">{new Date(round.scheduledDate).toLocaleDateString("fr-FR")}</div>
                                    {round.payout ? (
                                        <Badge variant="secondary" className="mt-1 gap-1">
                                            <Gift className="h-3 w-3" /> Distribuée
                                        </Badge>
                                    ) : round.status === "COMPLETED" ? (
                                        <Button size="sm" variant="outline" className="mt-1 h-6 text-[10px]" disabled={payoutPending} onClick={() => submitAssignPayout(round.id)}>
                                            Attribuer la cagnotte
                                        </Button>
                                    ) : null}
                                    {canManageGroup && round.status !== "CLOSED" && (
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button size="sm" variant="ghost" className="mt-1 h-6 text-[10px] gap-1" disabled={closeRoundPending}>
                                                    <Lock className="h-3 w-3" /> Clôturer ce tour
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Clôturer le tour {round.roundNumber} ?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Les membres n&apos;ayant pas soldé leur cotisation ou leurs frais verront le solde restant reporté sur le tour suivant. Cette action est irréversible.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => submitCloseRound(round.id)}>Clôturer</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {membersLoading && (
                            <tr>
                                <td colSpan={rounds.length + 1} className="px-4 py-10 text-center text-muted-foreground">
                                    Chargement…
                                </td>
                            </tr>
                        )}
                        {!membersLoading && members.length === 0 && (
                            <tr>
                                <td colSpan={rounds.length + 1} className="px-4 py-10 text-center text-muted-foreground">
                                    {query ? "Aucun membre ne correspond à cette recherche." : "Aucun membre dans cette tontine pour le moment."}
                                </td>
                            </tr>
                        )}
                        {members.map((member) => (
                            <tr key={member.id} className="hover:bg-muted/30">
                                <td className="sticky left-0 z-10 bg-background px-4 py-2.5 border-b border-border font-medium text-foreground">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0">{member.payoutOrder}</span>
                                        <span className="truncate">{member.user.fullName}</span>
                                    </div>
                                </td>
                                {rounds.map((round) => {
                                    const cell = cellFor(round.id, member.id);
                                    if (!cell) {
                                        return <td key={round.id} className="px-3 py-2.5 border-b border-l border-border text-center text-muted-foreground">—</td>;
                                    }
                                    return (
                                        <td
                                            key={round.id}
                                            className="px-3 py-2.5 border-b border-l border-border text-center cursor-pointer transition-colors hover:bg-muted/30"
                                            onClick={() => setSelectedCell(cell)}
                                        >
                                            <div className={cn("inline-flex flex-col items-center gap-0.5 rounded-md px-2 py-1 transition-transform hover:scale-[1.03]", statusStyle[cell.status])}>
                                                <span className="font-semibold text-xs">{cell.amountPaid.toLocaleString("fr-FR")} / {cell.amountDue.toLocaleString("fr-FR")} F</span>
                                                <span className="text-[10px] flex items-center gap-1">
                                                    {cell.status === "COMPLETED" && <CheckCircle2 className="h-3 w-3" />}
                                                    {statusLabel[cell.status]}
                                                </span>
                                            </div>
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <TablePagination page={page} limit={PAGE_SIZE} total={membersTotal} totalPages={membersTotalPages} onPageChange={setPage} />

            <Sheet open={!!selectedCell} onOpenChange={(open) => !open && setSelectedCell(null)}>
                <SheetContent>
                    {selectedCell && (
                        <>
                            <SheetHeader>
                                <SheetTitle>{selectedCell.groupMember.user.fullName}</SheetTitle>
                            </SheetHeader>
                            <div className="px-4 space-y-4">
                                <div className="rounded-lg border border-border bg-card/50 divide-y divide-border">
                                    <Row label="Cotisation" value={`${selectedCell.amountDue.toLocaleString("fr-FR")} F`} />
                                    <Row label="Déjà payé" value={`${selectedCell.amountPaid.toLocaleString("fr-FR")} F`} />
                                    <Row label="Restant (cotisation)" value={`${(selectedCell.amountDue - selectedCell.amountPaid).toLocaleString("fr-FR")} F`} />
                                    {selectedCell.feeDue > 0 && (
                                        <>
                                            <Row label="Frais" value={`${selectedCell.feeDue.toLocaleString("fr-FR")} F`} />
                                            <Row label="Frais payés" value={`${selectedCell.feePaid.toLocaleString("fr-FR")} F`} />
                                        </>
                                    )}
                                    <Row
                                        label="Statut"
                                        value={
                                            <Badge className={statusStyle[selectedCell.status]} variant="secondary">
                                                {statusLabel[selectedCell.status]}
                                            </Badge>
                                        }
                                    />
                                </div>

                                {selectedCell.status !== "CLOSED" && selectedCell.amountDue - selectedCell.amountPaid + selectedCell.feeDue - selectedCell.feePaid > 0 && (
                                    <Form {...paymentForm}>
                                        <form onSubmit={paymentForm.handleSubmit((v) => submitPayment(v))} className="space-y-3">
                                            <FormField
                                                control={paymentForm.control}
                                                name="amount"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Enregistrer un versement</FormLabel>
                                                        <FormControl>
                                                            <Input
                                                                type="number"
                                                                placeholder="Montant"
                                                                {...field}
                                                                value={field.value ?? ""}
                                                                onChange={(e) => field.onChange(e.target.valueAsNumber)}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={paymentForm.control}
                                                name="note"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormControl>
                                                            <Input placeholder="Note (optionnel)" {...field} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <SheetFooter className="px-0">
                                                <Button type="submit" disabled={paymentPending} className="w-full">
                                                    {paymentPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                                    Enregistrer le versement
                                                </Button>
                                            </SheetFooter>
                                        </form>
                                    </Form>
                                )}
                            </div>
                        </>
                    )}
                </SheetContent>
            </Sheet>
        </PageTransition>
    );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-semibold text-foreground">{value}</span>
        </div>
    );
}
