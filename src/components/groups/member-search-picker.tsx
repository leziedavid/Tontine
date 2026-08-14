"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TablePagination } from "@/components/ui/table/Pagination";
import { getAssociationMembers } from "@/lib/api";
import { useDebounce } from "@/hooks/useDebounce";
import { AssociationMemberWithUser } from "@/types/interface";

const PAGE_SIZE = 10;

interface MemberSearchPickerProps {
    associationId: string;
    /** userId déjà présents (membres/gestionnaires actuels) — filtrés des résultats, à titre de confort UX. */
    excludeUserIds?: string[];
    selected: { fullName: string; phone: string | null } | null;
    onSelect: (member: AssociationMemberWithUser) => void;
    onClear: () => void;
    placeholder?: string;
}

/**
 * Recherche par nom ou téléphone, scopée aux membres de l'association (pas d'annuaire global) —
 * paginée côté backend (getAssociationMembers -> associations.service.listMembers) pour rester
 * rapide même avec un grand nombre de membres, plutôt que de tout charger côté client.
 */
export function MemberSearchPicker({ associationId, excludeUserIds = [], selected, onSelect, onClear, placeholder }: MemberSearchPickerProps) {
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const debouncedQuery = useDebounce(query, 350);
    const trimmed = debouncedQuery.trim();

    // Toute nouvelle recherche repart de la page 1 — même règle que usePaginationParams.setQuery.
    useEffect(() => {
        setPage(1);
    }, [trimmed]);

    const { data, isFetching } = useQuery({
        queryKey: ["association-member-search", associationId, trimmed, page],
        queryFn: () => getAssociationMembers(associationId, { query: trimmed, page, limit: PAGE_SIZE }),
        enabled: !selected && trimmed.length >= 2,
    });

    const results = (data?.data?.data ?? []).filter((m) => !excludeUserIds.includes(m.userId));
    const total = data?.data?.total ?? 0;
    const totalPages = data?.data?.totalPages ?? 1;

    if (selected) {
        return (
            <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-2">
                <div>
                    <p className="text-sm font-medium text-foreground">{selected.fullName}</p>
                    <p className="text-xs text-muted-foreground">{selected.phone || "—"}</p>
                </div>
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={onClear}>
                    <X className="h-4 w-4" />
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-2">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={placeholder ?? "Nom ou téléphone..."}
                    className="pl-9"
                />
            </div>
            {trimmed.length >= 2 && (
                <div className="max-h-48 overflow-y-auto rounded-md border border-border divide-y divide-border">
                    {isFetching && (
                        <div className="p-3 text-sm text-muted-foreground flex items-center gap-2">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Recherche...
                        </div>
                    )}
                    {!isFetching && results.length === 0 && (
                        <div className="p-3 text-sm text-muted-foreground">Aucun membre de l&apos;association ne correspond.</div>
                    )}
                    {!isFetching &&
                        results.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() => onSelect(m)}
                                className="w-full text-left px-3 py-2 hover:bg-muted/60 transition-colors"
                            >
                                <p className="text-sm font-medium text-foreground">{m.user.fullName}</p>
                                <p className="text-xs text-muted-foreground">{m.user.phone || "—"}</p>
                            </button>
                        ))}
                </div>
            )}
            {!isFetching && total > PAGE_SIZE && (
                <TablePagination page={page} limit={PAGE_SIZE} total={total} totalPages={totalPages} onPageChange={setPage} />
            )}
        </div>
    );
}
