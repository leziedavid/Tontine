"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ColumnDef } from "@tanstack/react-table";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, SheetTrigger } from "@/components/ui/sheet";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { GenericTable } from "@/components/ui/table/table";
import { getAssociations, createAssociation } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { Association } from "@/types/interface";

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

    const { data, isLoading } = useQuery({
        queryKey: queryKeys.associations.list(),
        queryFn: () => getAssociations(),
    });
    const associations = data?.data?.data ?? [];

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
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Associations</h1>
                    <p className="text-sm text-muted-foreground">Gérez vos associations et leurs tontines.</p>
                </div>
                <Sheet open={open} onOpenChange={setOpen}>
                    <SheetTrigger asChild>
                        <Button>
                            <Plus className="h-4 w-4" />
                            Nouvelle association
                        </Button>
                    </SheetTrigger>
                    <SheetContent>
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

            <GenericTable
                columns={columns}
                data={associations}
                loading={isLoading}
                emptyMessage="Aucune association pour l'instant."
                searchKey="name"
                actions={[{ icon: Plus, label: "Voir", value: "view" }]}
                onAction={(action, row) => {
                    if (action === "view") router.push(`/associations/${row.id}`);
                }}
            />
        </div>
    );
}
