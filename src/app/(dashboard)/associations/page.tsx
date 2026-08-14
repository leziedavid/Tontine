"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ColumnDef } from "@tanstack/react-table";
import { Loader2, Plus, Building2, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, SheetTrigger } from "@/components/ui/sheet";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { GenericTable } from "@/components/ui/table/table";
import { TablePagination } from "@/components/ui/table/Pagination";
import { PageTransition } from "@/components/ui/page-transition";
import BackButton from "@/components/ui/back-button";
import { getAssociations, createAssociation } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePaginationParams } from "@/hooks/usePaginationParams";
import { useDebounce } from "@/hooks/useDebounce";
import { Association } from "@/types/interface";

const PAGE_SIZE = 10;

const createAssociationSchema = z.object({
    name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
    description: z.string().optional(),
});
type CreateAssociationValues = z.infer<typeof createAssociationSchema>;

const roleLabel: Record<string, string> = { PRESIDENT: "Président", GESTIONNAIRE: "Gestionnaire", MEMBRE: "Membre" };

export default function AssociationsPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [open, setOpen] = useState(false);
    const isMobile = useIsMobile();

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
        queryKey: queryKeys.associations.list({ page, query }),
        queryFn: () => getAssociations({ page, limit: PAGE_SIZE, query: query || undefined }),
    });
    const associations = data?.data?.data ?? [];
    const total = data?.data?.total ?? 0;
    const totalPages = data?.data?.totalPages ?? 1;

    const form = useForm<CreateAssociationValues>({
        resolver: zodResolver(createAssociationSchema),
        defaultValues: { name: "", description: "" },
    });

    const { mutate: submit, isPending } = useMutation({
        mutationFn: (values: CreateAssociationValues) => createAssociation(values),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success("Association créée");
                queryClient.invalidateQueries({ queryKey: queryKeys.associations.all });
                setOpen(false);
                form.reset();
                router.push(`/associations/${res.data.id}`);
            } else {
                toast.error(res.message || "Erreur lors de la création");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const columns: ColumnDef<Association>[] = [
        { accessorKey: "name", header: "Nom" },
        {
            accessorKey: "myRole",
            header: "Mon rôle",
            cell: ({ row }) => (row.original.myRole ? <Badge variant="secondary">{roleLabel[row.original.myRole]}</Badge> : <Badge variant="outline">Admin</Badge>),
        },
        {
            accessorKey: "createdAt",
            header: "Créée le",
            cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString("fr-FR"),
        },
    ];

    return (
        <PageTransition className="space-y-6 pb-safe md:pb-0">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between stagger-item">
                <div className="flex items-center gap-3">
                    <BackButton />
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Associations</h1>
                        <p className="text-sm text-muted-foreground">Gérez vos associations et leurs tontines.</p>
                    </div>
                </div>
                <Sheet open={open} onOpenChange={setOpen}>
                    <SheetTrigger asChild>
                        <Button>
                            <Plus className="h-4 w-4" />
                            Nouvelle association
                        </Button>
                    </SheetTrigger>
                    <SheetContent side={isMobile ? "bottom" : "right"}>
                        <SheetHeader>
                            <SheetTitle>Créer une association</SheetTitle>
                        </SheetHeader>
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit((v) => submit(v))} className="space-y-4 px-4">
                                <FormField
                                    control={form.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Nom</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Association des Amis" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="description"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Description</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder="Optionnel" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <SheetFooter className="px-0">
                                    <Button type="submit" disabled={isPending} className="w-full">
                                        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                        Créer
                                    </Button>
                                </SheetFooter>
                            </form>
                        </Form>
                    </SheetContent>
                </Sheet>
            </div>

            <div className="relative stagger-item">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Rechercher une association..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="pl-9"
                />
            </div>

            {/* Mobile — cartes empilées, tactile, sans scroll horizontal */}
            <div className="space-y-2 md:hidden stagger-item">
                {isLoading &&
                    Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-[72px] w-full rounded-2xl skeleton-shimmer" />)}
                {!isLoading && associations.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-10">Aucune association pour l&apos;instant.</p>
                )}
                {associations.map((a) => (
                    <button
                        key={a.id}
                        onClick={() => router.push(`/associations/${a.id}`)}
                        className="w-full rounded-2xl border border-border bg-card/50 p-4 flex items-center gap-3 text-left hover-lift active:scale-[0.99] transition-transform"
                    >
                        <div className="h-11 w-11 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                            <Building2 className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-semibold text-foreground truncate">{a.name}</p>
                            <p className="text-xs text-muted-foreground">{new Date(a.createdAt).toLocaleDateString("fr-FR")}</p>
                        </div>
                        {a.myRole ? <Badge variant="secondary">{roleLabel[a.myRole]}</Badge> : <Badge variant="outline">Admin</Badge>}
                        <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </button>
                ))}
            </div>

            {/* Tablette/desktop — tableau existant */}
            <div className="hidden md:block stagger-item">
                <GenericTable
                    columns={columns}
                    data={associations}
                    loading={isLoading}
                    emptyMessage="Aucune association pour l'instant."
                    actions={[{ icon: Plus, label: "Voir", value: "view" }]}
                    onAction={(action, row) => {
                        if (action === "view") router.push(`/associations/${row.id}`);
                    }}
                />
            </div>

            <TablePagination page={page} limit={PAGE_SIZE} total={total} totalPages={totalPages} onPageChange={setPage} />
        </PageTransition>
    );
}
