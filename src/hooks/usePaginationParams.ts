"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Pagination + recherche synchronisées à l'URL (plutôt qu'en state local, contrairement à
 * l'implémentation de référence in-seach) : `router.back()` et le rafraîchissement de la page
 * restaurent naturellement la page/recherche précédente. `namespace` permet plusieurs listes
 * indépendantes sur une même page (ex. "members"/"managers") sans collision de clés.
 */
export function usePaginationParams(namespace?: string) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const pageKey = namespace ? `${namespace}Page` : "page";
    const queryKey = namespace ? `${namespace}Q` : "q";

    const page = Math.max(1, Number(searchParams.get(pageKey)) || 1);
    const query = searchParams.get(queryKey) ?? "";

    const push = useCallback(
        (mutate: (params: URLSearchParams) => void) => {
            const params = new URLSearchParams(searchParams.toString());
            mutate(params);
            const qs = params.toString();
            router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        },
        [pathname, router, searchParams],
    );

    const setPage = useCallback(
        (newPage: number) => {
            push((params) => {
                if (newPage <= 1) params.delete(pageKey);
                else params.set(pageKey, String(newPage));
            });
        },
        [push, pageKey],
    );

    const setQuery = useCallback(
        (newQuery: string) => {
            push((params) => {
                if (newQuery) params.set(queryKey, newQuery);
                else params.delete(queryKey);
                params.delete(pageKey); // toute nouvelle recherche repart de la page 1
            });
        },
        [push, queryKey, pageKey],
    );

    return { page, query, setPage, setQuery };
}
