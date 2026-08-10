"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ColumnDef } from "@tanstack/react-table";
import { Loader2, Plus, UserMinus, Grid3x3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { GenericTable } from "@/components/ui/table/table";
import { getGroup, updateGroup, getGroupMembers, addGroupMember, getGroupManagers, assignGroupManager, revokeGroupManager } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { GroupMemberWithUser, GroupManagerWithUser, GroupWithRounds, FeeType } from "@/types/interface";

const feeLabel: Record<FeeType, string> = { NONE: "Aucun", FIXED: "Fixe", PERCENTAGE: "Pourcentage" };

const settingsSchema = z.object({
    name: z.string().min(2),
    description: z.string().optional(),
    feeType: z.enum(["NONE", "FIXED", "PERCENTAGE"]),
    feeValue: z.number().min(0).optional(),
});
type SettingsValues = z.infer<typeof settingsSchema>;

const addMemberSchema = z.object({ userId: z.string().min(1, "Identifiant requis"), payoutOrder: z.number().int().positive() });
type AddMemberValues = z.infer<typeof addMemberSchema>;

const addManagerSchema = z.object({ userId: z.string().min(1, "Identifiant requis") });
type AddManagerValues = z.infer<typeof addManagerSchema>;

export default function GroupDetailPage() {
    const params = useParams<{ id: string }>();
    const groupId = params.id;
    const router = useRouter();
    const queryClient = useQueryClient();
    const [memberSheetOpen, setMemberSheetOpen] = useState(false);
    const [managerSheetOpen, setManagerSheetOpen] = useState(false);

    const { data: groupData } = useQuery({ queryKey: queryKeys.groups.detail(groupId), queryFn: () => getGroup(groupId) });
    const group = groupData?.data;

    const { data: membersData, isLoading: membersLoading } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "members"],
        queryFn: () => getGroupMembers(groupId),
    });
    const members = membersData?.data ?? [];

    const { data: managersData, isLoading: managersLoading } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "managers"],
        queryFn: () => getGroupManagers(groupId),
    });
    const managers = managersData?.data ?? [];

    // payoutOrder est z.coerce.number() — pas de générique explicite, voir plus haut.
    const memberForm = useForm({ resolver: zodResolver(addMemberSchema), defaultValues: { userId: "", payoutOrder: members.length + 1 } });
    const { mutate: submitMember, isPending: memberPending } = useMutation({
        mutationFn: (values: AddMemberValues) => addGroupMember(groupId, values),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success("Membre ajouté à la tontine");
                queryClient.invalidateQueries({ queryKey: [...queryKeys.groups.detail(groupId), "members"] });
                setMemberSheetOpen(false);
                memberForm.reset();
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const managerForm = useForm<AddManagerValues>({ resolver: zodResolver(addManagerSchema), defaultValues: { userId: "" } });
    const { mutate: submitManager, isPending: managerPending } = useMutation({
        mutationFn: (values: AddManagerValues) => assignGroupManager(groupId, values.userId),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success("Gestionnaire assigné");
                queryClient.invalidateQueries({ queryKey: [...queryKeys.groups.detail(groupId), "managers"] });
                setManagerSheetOpen(false);
                managerForm.reset();
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const { mutate: removeManager } = useMutation({
        mutationFn: (userId: string) => revokeGroupManager(groupId, userId),
        onSuccess: () => {
            toast.success("Gestionnaire retiré");
            queryClient.invalidateQueries({ queryKey: [...queryKeys.groups.detail(groupId), "managers"] });
        },
        onError: () => toast.error("Action impossible"),
    });

    const memberColumns: ColumnDef<GroupMemberWithUser>[] = [
        { accessorKey: "payoutOrder", header: "Ordre" },
        { accessorKey: "user.fullName", header: "Nom", cell: ({ row }) => row.original.user.fullName },
        { accessorKey: "user.phone", header: "Téléphone", cell: ({ row }) => row.original.user.phone || "—" },
        { accessorKey: "status", header: "Statut", cell: ({ row }) => <Badge variant={row.original.status === "ACTIVE" ? "default" : "outline"}>{row.original.status}</Badge> },
    ];

    const managerColumns: ColumnDef<GroupManagerWithUser>[] = [
        { accessorKey: "user.fullName", header: "Nom", cell: ({ row }) => row.original.user.fullName },
        { accessorKey: "user.phone", header: "Téléphone", cell: ({ row }) => row.original.user.phone || "—" },
    ];

    if (!group) return <div className="text-muted-foreground">Chargement…</div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">{group.name}</h1>
                    <p className="text-sm text-muted-foreground">
                        {group.amountPerCycle.toLocaleString("fr-FR")} F · {group.totalRounds} rounds
                    </p>
                </div>
                <Button onClick={() => router.push(`/groups/${groupId}/rounds`)}>
                    <Grid3x3 className="h-4 w-4" />
                    Grille de pointage
                </Button>
            </div>

            <Tabs defaultValue="settings">
                <TabsList>
                    <TabsTrigger value="settings">Réglages</TabsTrigger>
                    <TabsTrigger value="members">Membres</TabsTrigger>
                    <TabsTrigger value="managers">Gestionnaires</TabsTrigger>
                </TabsList>

                <TabsContent value="settings" className="mt-4">
                    <GroupSettingsForm group={group} groupId={groupId} />
                </TabsContent>

                <TabsContent value="members" className="space-y-4 mt-4">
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
                                    <SheetTitle>Ajouter un membre à la tontine</SheetTitle>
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
                                                        <Input placeholder="ID de l'utilisateur (déjà membre de l'association)" {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={memberForm.control}
                                            name="payoutOrder"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Position dans la rotation</FormLabel>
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
                    <GenericTable columns={memberColumns} data={members} loading={membersLoading} emptyMessage="Aucun membre dans cette tontine." />
                </TabsContent>

                <TabsContent value="managers" className="space-y-4 mt-4">
                    <div className="flex justify-end">
                        <Sheet open={managerSheetOpen} onOpenChange={setManagerSheetOpen}>
                            <SheetTrigger asChild>
                                <Button>
                                    <Plus className="h-4 w-4" />
                                    Assigner un gestionnaire
                                </Button>
                            </SheetTrigger>
                            <SheetContent>
                                <SheetHeader>
                                    <SheetTitle>Assigner un gestionnaire</SheetTitle>
                                </SheetHeader>
                                <Form {...managerForm}>
                                    <form onSubmit={managerForm.handleSubmit((v) => submitManager(v))} className="space-y-4 px-4">
                                        <FormField
                                            control={managerForm.control}
                                            name="userId"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Identifiant utilisateur</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="ID du gestionnaire (rôle GESTIONNAIRE dans l'association)" {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <SheetFooter className="px-0">
                                            <Button type="submit" disabled={managerPending} className="w-full">
                                                {managerPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                                Assigner
                                            </Button>
                                        </SheetFooter>
                                    </form>
                                </Form>
                            </SheetContent>
                        </Sheet>
                    </div>
                    <GenericTable
                        columns={managerColumns}
                        data={managers}
                        loading={managersLoading}
                        emptyMessage="Aucun gestionnaire assigné à cette tontine."
                        actions={[{ icon: UserMinus, label: "Retirer", value: "remove", variant: "destructive" }]}
                        onAction={(action, row) => {
                            if (action === "remove") removeManager(row.userId);
                        }}
                    />
                </TabsContent>
            </Tabs>
        </div>
    );
}

/**
 * Formulaire de réglages extrait en composant à part : `group` y est un prop non-nullable
 * (le parent ne le monte qu'une fois les données chargées), donc `useForm({ defaultValues })`
 * reçoit les bonnes valeurs dès le tout premier rendu — même mécanisme que le formulaire de
 * création de tontine, qui fonctionne correctement. Peupler un <Select> Radix (Controller)
 * de façon asynchrone après le montage (via `values` ou un `reset()` dans un useEffect) s'est
 * avéré non fiable en test navigateur : le Select se remet à vide ~200ms après le reset.
 */
function GroupSettingsForm({ group, groupId }: { group: GroupWithRounds; groupId: string }) {
    const queryClient = useQueryClient();
    const settingsForm = useForm({
        resolver: zodResolver(settingsSchema),
        defaultValues: { name: group.name, description: group.description ?? "", feeType: group.feeType, feeValue: group.feeValue },
    });
    const watchFeeType = settingsForm.watch("feeType");

    const { mutate: saveSettings, isPending: savingSettings } = useMutation({
        mutationFn: (values: SettingsValues) => updateGroup(groupId, values),
        onSuccess: (res) => {
            if (res.statusCode === 200) {
                toast.success("Tontine mise à jour");
                queryClient.invalidateQueries({ queryKey: queryKeys.groups.detail(groupId) });
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    return (
        <Card className="max-w-lg">
            <CardHeader>
                <CardTitle className="text-base">Paramètres de la tontine</CardTitle>
            </CardHeader>
            <CardContent>
                <Form {...settingsForm}>
                    <form onSubmit={settingsForm.handleSubmit((v) => saveSettings(v))} className="space-y-4">
                        <FormField
                            control={settingsForm.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nom</FormLabel>
                                    <FormControl>
                                        <Input {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={settingsForm.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Description</FormLabel>
                                    <FormControl>
                                        <Textarea {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={settingsForm.control}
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
                                control={settingsForm.control}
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
                        <p className="text-xs text-muted-foreground">
                            Le cycle, la date de début et le nombre de rounds ne sont pas modifiables après création (les rounds sont déjà planifiés).
                        </p>
                        <Button type="submit" disabled={savingSettings}>
                            {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
                            Enregistrer
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}
