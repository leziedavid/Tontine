"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ColumnDef } from "@tanstack/react-table";
import { Building2, Ban, CheckCircle2, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { GenericTable } from "@/components/ui/table/table";
import { TablePagination } from "@/components/ui/table/Pagination";
import { PageTransition } from "@/components/ui/page-transition";
import BackButton from "@/components/ui/back-button";
import { getAdminOrganizations, suspendOrganization, reactivateOrganization, suspendUser, reactivateUser } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { usePaginationParams } from "@/hooks/usePaginationParams";
import { useDebounce } from "@/hooks/useDebounce";
import { AdminOrganization } from "@/types/interface";

const PAGE_SIZE = 10;

/**
 * Supervision plateforme (SUPER_ADMIN) : liste des organisations, suspension/réactivation
 * d'une organisation ou de son propriétaire. Jamais de détail interne d'une tontine (membres,
 * cotisations...) — la gestion de tontine reste exclusive à PRESIDENT/GESTIONNAIRE, cf. backend
 * (AssociationRoleGuard/GroupRoleGuard n'ont plus aucun bypass SUPER_ADMIN).
 */
export default function AdminPage() {
    const queryClient = useQueryClient();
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

    const { data, isLoading } = useQuery({
        queryKey: ["admin", "organizations", page, query],
        queryFn: () => getAdminOrganizations({ page, limit: PAGE_SIZE, query: query || undefined }),
    });
    const organizations = data?.data?.data ?? [];
    const total = data?.data?.total ?? 0;
    const totalPages = data?.data?.totalPages ?? 1;

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ["admin", "organizations"] });

    const { mutate: toggleOrg } = useMutation({
        mutationFn: ({ id, active }: { id: string; active: boolean }) => (active ? reactivateOrganization(id) : suspendOrganization(id)),
        onSuccess: () => {
            toast.success("Organisation mise à jour");
            invalidate();
        },
        onError: () => toast.error("Action impossible"),
    });

    const { mutate: toggleOwner } = useMutation({
        mutationFn: ({ id, active }: { id: string; active: boolean }) => (active ? reactivateUser(id) : suspendUser(id)),
        onSuccess: () => {
            toast.success("Utilisateur mis à jour");
            invalidate();
        },
        onError: () => toast.error("Action impossible"),
    });

    const columns: ColumnDef<AdminOrganization>[] = [
        { accessorKey: "name", header: "Nom" },
        { accessorKey: "owner.fullName", header: "Propriétaire", cell: ({ row }) => `${row.original.owner.fullName} · ${row.original.owner.phone}` },
        { accessorKey: "memberCount", header: "Membres" },
        { accessorKey: "groupCount", header: "Groupes" },
        {
            accessorKey: "isActive",
            header: "Statut",
            cell: ({ row }) => <Badge variant={row.original.isActive ? "default" : "destructive"}>{row.original.isActive ? "Active" : "Suspendue"}</Badge>,
        },
    ];

    return (
        <PageTransition className="space-y-6 pb-safe md:pb-0">
            <div className="flex items-center gap-3 stagger-item">
                <BackButton />
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Administration</h1>
                    <p className="text-sm text-muted-foreground">Supervision de la plateforme — organisations et comptes.</p>
                </div>
            </div>

            <div className="relative stagger-item">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Rechercher une organisation..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="pl-9"
                />
            </div>

            {/* Mobile — cartes empilées */}
            <div className="space-y-2 md:hidden stagger-item">
                {isLoading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-[92px] w-full rounded-2xl skeleton-shimmer" />)}
                {!isLoading && organizations.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-10">Aucune organisation pour l&apos;instant.</p>
                )}
                {organizations.map((org) => (
                    <div key={org.id} className="rounded-2xl border border-border bg-card/50 p-4 space-y-3 hover-lift">
                        <div className="flex items-center gap-3">
                            <div className="h-11 w-11 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                                <Building2 className="h-5 w-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-foreground truncate">{org.name}</p>
                                <p className="text-xs text-muted-foreground truncate">{org.owner.fullName} · {org.owner.phone}</p>
                            </div>
                            <Badge variant={org.isActive ? "default" : "destructive"}>{org.isActive ? "Active" : "Suspendue"}</Badge>
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
                            <span>{org.memberCount} membre{org.memberCount > 1 ? "s" : ""} · {org.groupCount} groupe{org.groupCount > 1 ? "s" : ""}</span>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => toggleOrg({ id: org.id, active: !org.isActive })}
                                className="flex-1 h-9 rounded-lg border border-border text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                            >
                                {org.isActive ? <Ban className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                                {org.isActive ? "Suspendre l'organisation" : "Réactiver l'organisation"}
                            </button>
                            <button
                                onClick={() => toggleOwner({ id: org.owner.id, active: !org.owner.isActive })}
                                className="flex-1 h-9 rounded-lg border border-border text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                            >
                                {org.owner.isActive ? <Ban className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                                {org.owner.isActive ? "Suspendre le propriétaire" : "Réactiver le propriétaire"}
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Desktop/tablette — tableau */}
            <div className="hidden md:block stagger-item">
                <GenericTable
                    columns={columns}
                    data={organizations}
                    loading={isLoading}
                    emptyMessage="Aucune organisation pour l'instant."
                    actions={[
                        { icon: Ban, label: "Suspendre / réactiver l'organisation", value: "toggle-org" },
                        { icon: Ban, label: "Suspendre / réactiver le propriétaire", value: "toggle-owner" },
                    ]}
                    onAction={(action, row) => {
                        if (action === "toggle-org") toggleOrg({ id: row.id, active: !row.isActive });
                        if (action === "toggle-owner") toggleOwner({ id: row.owner.id, active: !row.owner.isActive });
                    }}
                />
            </div>

            <TablePagination page={page} limit={PAGE_SIZE} total={total} totalPages={totalPages} onPageChange={setPage} />
        </PageTransition>
    );
}
