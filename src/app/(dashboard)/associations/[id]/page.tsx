"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ColumnDef } from "@tanstack/react-table";
import { Loader2, Plus, UserMinus, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { GenericTable } from "@/components/ui/table/table";
import {
    getAssociation,
    getAssociationMembers,
    addAssociationMember,
    updateAssociationMember,
    getGroups,
    createGroup,
} from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { AssociationMemberWithUser, Group, GroupCycleType, FeeType } from "@/types/interface";

const roleLabel: Record<string, string> = { PRESIDENT: "Président", GESTIONNAIRE: "Gestionnaire", MEMBRE: "Membre" };

const addMemberSchema = z.object({
    userId: z.string().min(1, "Identifiant utilisateur requis"),
    role: z.enum(["PRESIDENT", "GESTIONNAIRE", "MEMBRE"]),
});
type AddMemberValues = z.infer<typeof addMemberSchema>;

const createGroupSchema = z
    .object({
        name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
        cycleType: z.enum(["WEEKLY", "BI_WEEKLY", "MONTHLY", "CUSTOM"]),
        frequencyDays: z.number().optional(),
        amountPerCycle: z.number().positive("Le montant doit être positif"),
        startDate: z.string().min(1, "Date de début requise"),
        totalRounds: z.number().int().positive("Nombre de rounds requis"),
        feeType: z.enum(["NONE", "FIXED", "PERCENTAGE"]),
        feeValue: z.number().min(0).optional(),
    })
    .refine((v) => v.cycleType !== "CUSTOM" || (v.frequencyDays && v.frequencyDays > 0), {
        message: "Fréquence (en jours) requise pour un cycle personnalisé",
        path: ["frequencyDays"],
    });
type CreateGroupValues = z.infer<typeof createGroupSchema>;

const cycleLabel: Record<GroupCycleType, string> = { WEEKLY: "Hebdomadaire", BI_WEEKLY: "Bi-hebdomadaire", MONTHLY: "Mensuel", CUSTOM: "Personnalisé" };
const feeLabel: Record<FeeType, string> = { NONE: "Aucun", FIXED: "Fixe", PERCENTAGE: "Pourcentage" };

export default function AssociationDetailPage() {
    const params = useParams<{ id: string }>();
    const associationId = params.id;
    const router = useRouter();
    const queryClient = useQueryClient();
    const [memberSheetOpen, setMemberSheetOpen] = useState(false);
    const [groupSheetOpen, setGroupSheetOpen] = useState(false);

    const { data: assocData } = useQuery({
        queryKey: queryKeys.associations.detail(associationId),
        queryFn: () => getAssociation(associationId),
    });
    const association = assocData?.data;
    const canManage = association?.myRole === "PRESIDENT";

    const { data: membersData, isLoading: membersLoading } = useQuery({
        queryKey: [...queryKeys.associations.detail(associationId), "members"],
        queryFn: () => getAssociationMembers(associationId),
        enabled: canManage || association?.myRole === "GESTIONNAIRE",
    });
    const members = membersData?.data?.data ?? [];

    const { data: groupsData, isLoading: groupsLoading } = useQuery({
        queryKey: [...queryKeys.associations.detail(associationId), "groups"],
        queryFn: () => getGroups(associationId),
    });
    const groups = groupsData?.data?.data ?? [];

    const memberForm = useForm<AddMemberValues>({ resolver: zodResolver(addMemberSchema), defaultValues: { userId: "", role: "MEMBRE" } });
    const { mutate: submitMember, isPending: memberPending } = useMutation({
        mutationFn: (values: AddMemberValues) => addAssociationMember(associationId, values),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success("Membre ajouté");
                queryClient.invalidateQueries({ queryKey: [...queryKeys.associations.detail(associationId), "members"] });
                setMemberSheetOpen(false);
                memberForm.reset();
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const { mutate: changeRole } = useMutation({
        mutationFn: ({ memberId, status }: { memberId: string; status: "SUSPENDED" | "ACTIVE" | "REMOVED" }) =>
            updateAssociationMember(associationId, memberId, { status }),
        onSuccess: () => {
            toast.success("Membre mis à jour");
            queryClient.invalidateQueries({ queryKey: [...queryKeys.associations.detail(associationId), "members"] });
        },
        onError: () => toast.error("Action impossible"),
    });

    // Pas de générique explicite ici : les champs z.coerce.number() font diverger le type
    // d'entrée (avant coercion) du type de sortie du schéma zod, et forcer le générique de
    // useForm() au type de sortie casse l'inférence interne du resolver. Laisser TS inférer
    // depuis zodResolver(schema) résout ce conflit (friction connue zod v4 + @hookform/resolvers v5).
    const groupForm = useForm({
        resolver: zodResolver(createGroupSchema),
        defaultValues: { name: "", cycleType: "MONTHLY", amountPerCycle: 10000, startDate: "", totalRounds: 6, feeType: "NONE", feeValue: 0 },
    });
    const watchCycle = groupForm.watch("cycleType");
    const watchFeeType = groupForm.watch("feeType");

    const { mutate: submitGroup, isPending: groupPending } = useMutation({
        mutationFn: (values: CreateGroupValues) => createGroup(associationId, values),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success("Tontine créée");
                queryClient.invalidateQueries({ queryKey: [...queryKeys.associations.detail(associationId), "groups"] });
                setGroupSheetOpen(false);
                groupForm.reset();
                router.push(`/groups/${res.data.id}`);
            } else {
                toast.error(res.message || "Erreur lors de la création");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const memberColumns: ColumnDef<AssociationMemberWithUser>[] = [
        { accessorKey: "user.fullName", header: "Nom", cell: ({ row }) => row.original.user.fullName },
        { accessorKey: "user.phone", header: "Téléphone", cell: ({ row }) => row.original.user.phone || "—" },
        { accessorKey: "role", header: "Rôle", cell: ({ row }) => <Badge variant="secondary">{roleLabel[row.original.role]}</Badge> },
        { accessorKey: "status", header: "Statut", cell: ({ row }) => <Badge variant={row.original.status === "ACTIVE" ? "default" : "outline"}>{row.original.status}</Badge> },
    ];

    const groupColumns: ColumnDef<Group>[] = [
        { accessorKey: "name", header: "Nom" },
        { accessorKey: "cycleType", header: "Cycle", cell: ({ row }) => cycleLabel[row.original.cycleType] },
        { accessorKey: "amountPerCycle", header: "Cotisation", cell: ({ row }) => `${row.original.amountPerCycle.toLocaleString("fr-FR")} F` },
        { accessorKey: "status", header: "Statut", cell: ({ row }) => <Badge variant={row.original.status === "ACTIVE" ? "default" : "outline"}>{row.original.status}</Badge> },
    ];

    if (!association) return <div className="text-muted-foreground">Chargement…</div>;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-foreground">{association.name}</h1>
                <p className="text-sm text-muted-foreground">{association.description || "Aucune description"}</p>
            </div>

            <Tabs defaultValue="groups">
                <TabsList>
                    <TabsTrigger value="groups">Tontines</TabsTrigger>
                    {(canManage || association.myRole === "GESTIONNAIRE") && <TabsTrigger value="members">Membres</TabsTrigger>}
                </TabsList>

                <TabsContent value="groups" className="space-y-4 mt-4">
                    <div className="flex justify-end">
                        {canManage && (
                            <Sheet open={groupSheetOpen} onOpenChange={setGroupSheetOpen}>
                                <SheetTrigger asChild>
                                    <Button>
                                        <Plus className="h-4 w-4" />
                                        Nouvelle tontine
                                    </Button>
                                </SheetTrigger>
                                <SheetContent className="overflow-y-auto">
                                    <SheetHeader>
                                        <SheetTitle>Créer une tontine</SheetTitle>
                                    </SheetHeader>
                                    <Form {...groupForm}>
                                        <form onSubmit={groupForm.handleSubmit((v) => submitGroup(v))} className="space-y-4 px-4 pb-4">
                                            <FormField
                                                control={groupForm.control}
                                                name="name"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Nom</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="Tontine Mensuelle A" {...field} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={groupForm.control}
                                                name="cycleType"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Fréquence</FormLabel>
                                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                            <FormControl>
                                                                <SelectTrigger className="w-full">
                                                                    <SelectValue />
                                                                </SelectTrigger>
                                                            </FormControl>
                                                            <SelectContent>
                                                                {Object.entries(cycleLabel).map(([value, label]) => (
                                                                    <SelectItem key={value} value={value}>
                                                                        {label}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            {watchCycle === "CUSTOM" && (
                                                <FormField
                                                    control={groupForm.control}
                                                    name="frequencyDays"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Fréquence (jours)</FormLabel>
                                                            <FormControl>
                                                                <Input
                                                                    type="number"
                                                                    {...field}
                                                                    value={field.value ?? ""}
                                                                    onChange={(e) => field.onChange(e.target.valueAsNumber)}
                                                                />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            )}
                                            <FormField
                                                control={groupForm.control}
                                                name="amountPerCycle"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Montant de la cotisation</FormLabel>
                                                        <FormControl>
                                                            <Input
                                                                type="number"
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
                                                control={groupForm.control}
                                                name="startDate"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Date de début</FormLabel>
                                                        <FormControl>
                                                            <Input type="date" {...field} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={groupForm.control}
                                                name="totalRounds"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Nombre de rounds</FormLabel>
                                                        <FormControl>
                                                            <Input
                                                                type="number"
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
                                                control={groupForm.control}
                                                name="feeType"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Frais de gestion</FormLabel>
                                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                            <FormControl>
                                                                <SelectTrigger className="w-full">
                                                                    <SelectValue />
                                                                </SelectTrigger>
                                                            </FormControl>
                                                            <SelectContent>
                                                                {Object.entries(feeLabel).map(([value, label]) => (
                                                                    <SelectItem key={value} value={value}>
                                                                        {label}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            {watchFeeType !== "NONE" && (
                                                <FormField
                                                    control={groupForm.control}
                                                    name="feeValue"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>{watchFeeType === "FIXED" ? "Montant du frais" : "Pourcentage (%)"}</FormLabel>
                                                            <FormControl>
                                                                <Input
                                                                    type="number"
                                                                    {...field}
                                                                    value={field.value ?? ""}
                                                                    onChange={(e) => field.onChange(e.target.valueAsNumber)}
                                                                />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            )}
                                            <SheetFooter className="px-0">
                                                <Button type="submit" disabled={groupPending} className="w-full">
                                                    {groupPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                                    Créer la tontine
                                                </Button>
                                            </SheetFooter>
                                        </form>
                                    </Form>
                                </SheetContent>
                            </Sheet>
                        )}
                    </div>
                    <GenericTable
                        columns={groupColumns}
                        data={groups}
                        loading={groupsLoading}
                        emptyMessage="Aucune tontine dans cette association."
                        actions={[{ icon: Shield, label: "Ouvrir", value: "open" }]}
                        onAction={(action, row) => {
                            if (action === "open") router.push(`/groups/${row.id}`);
                        }}
                    />
                </TabsContent>

                {(canManage || association.myRole === "GESTIONNAIRE") && (
                    <TabsContent value="members" className="space-y-4 mt-4">
                        {canManage && (
                            <div className="flex justify-end">
                                <Sheet open={memberSheetOpen} onOpenChange={setMemberSheetOpen}>
                                    <SheetTrigger asChild>
                                        <Button>
                                            <Plus className="h-4 w-4" />
                                            Ajouter un membre
                                        </Button>
                                    </SheetTrigger>
                                    <SheetContent>
                                        <SheetHeader>
                                            <SheetTitle>Ajouter un membre</SheetTitle>
                                        </SheetHeader>
                                        <Form {...memberForm}>
                                            <form onSubmit={memberForm.handleSubmit((v) => submitMember(v))} className="space-y-4 px-4">
                                                <FormField
                                                    control={memberForm.control}
                                                    name="userId"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Identifiant utilisateur</FormLabel>
                                                            <FormControl>
                                                                <Input placeholder="ID de l'utilisateur" {...field} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                                <FormField
                                                    control={memberForm.control}
                                                    name="role"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Rôle</FormLabel>
                                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                                <FormControl>
                                                                    <SelectTrigger className="w-full">
                                                                        <SelectValue />
                                                                    </SelectTrigger>
                                                                </FormControl>
                                                                <SelectContent>
                                                                    {Object.entries(roleLabel).map(([value, label]) => (
                                                                        <SelectItem key={value} value={value}>
                                                                            {label}
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                                <SheetFooter className="px-0">
                                                    <Button type="submit" disabled={memberPending} className="w-full">
                                                        {memberPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                                        Ajouter
                                                    </Button>
                                                </SheetFooter>
                                            </form>
                                        </Form>
                                    </SheetContent>
                                </Sheet>
                            </div>
                        )}
                        <GenericTable
                            columns={memberColumns}
                            data={members}
                            loading={membersLoading}
                            emptyMessage="Aucun membre."
                            actions={
                                canManage
                                    ? [
                                          { icon: UserMinus, label: "Retirer", value: "remove", variant: "destructive" },
                                      ]
                                    : undefined
                            }
                            onAction={(action, row) => {
                                if (action === "remove") changeRole({ memberId: row.id, status: "REMOVED" });
                            }}
                        />
                    </TabsContent>
                )}
            </Tabs>
        </div>
    );
}
