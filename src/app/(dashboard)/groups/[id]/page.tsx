"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ColumnDef } from "@tanstack/react-table";
import { Loader2, Plus, UserMinus, Grid3x3, Lock, Trash2, Percent, Search, Pencil, Repeat, Settings, Users, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent, TabsIconList, type TabIconItem } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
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
import { MoreHorizontal } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { GenericTable } from "@/components/ui/table/table";
import { TablePagination } from "@/components/ui/table/Pagination";
import { PageTransition } from "@/components/ui/page-transition";
import BackButton from "@/components/ui/back-button";
import {
    getGroup,
    updateGroup,
    deleteGroup,
    getGroupMembers,
    addGroupMember,
    removeGroupMember,
    getGroupManagers,
    assignGroupManager,
    revokeGroupManager,
    getCycles,
    getCycle,
    createCycle,
    closeCycle,
    updateCycleFee,
    updateCycle,
    setCycleNextBeneficiary,
} from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { useAuthStore } from "@/store/authStore";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePaginationParams } from "@/hooks/usePaginationParams";
import { useDebounce } from "@/hooks/useDebounce";
import { GroupMemberWithUser, GroupManagerWithUser, AssociationMemberWithUser, Group, FeeType, GroupCycleType, BeneficiaryMode } from "@/types/interface";
import { MemberSearchPicker } from "@/components/groups/member-search-picker";

const feeLabel: Record<FeeType, string> = { NONE: "Aucun", FIXED: "Fixe", PERCENTAGE: "Pourcentage" };
const cycleLabel: Record<GroupCycleType, string> = { WEEKLY: "Hebdomadaire", BI_WEEKLY: "Bi-hebdomadaire", MONTHLY: "Mensuel", CUSTOM: "Personnalisé" };
const beneficiaryModeLabel: Record<BeneficiaryMode, string> = { MANUAL: "Manuel (ordre choisi)", AUTOMATIC: "Automatique (ancienneté)" };
const PAGE_SIZE = 10;

// Icônes mobiles des tabs — mêmes value que les TabsTrigger desktop juste en dessous, aucune
// route/permission ne dépend de cette liste, purement présentation (voir TabsIconList).
const groupTabIcons: TabIconItem[] = [
    { value: "cycle", label: "Ronde", icon: Repeat },
    { value: "settings", label: "Réglages", icon: Settings },
    { value: "members", label: "Membres", icon: Users },
    { value: "managers", label: "Gestionnaires", icon: Shield },
];

const settingsSchema = z.object({
    name: z.string().min(2),
    description: z.string().optional(),
});
type SettingsValues = z.infer<typeof settingsSchema>;

const createCycleSchema = z
    .object({
        cycleType: z.enum(["WEEKLY", "BI_WEEKLY", "MONTHLY", "CUSTOM"]),
        frequencyDays: z.number().optional(),
        amountPerCycle: z.number().positive("Le montant doit être positif"),
        startDate: z.string().min(1, "Date de début requise"),
        feeType: z.enum(["NONE", "FIXED", "PERCENTAGE"]),
        feeValue: z.number().min(0).optional(),
        beneficiaryMode: z.enum(["MANUAL", "AUTOMATIC"]),
    })
    .refine((v) => v.cycleType !== "CUSTOM" || (v.frequencyDays && v.frequencyDays > 0), {
        message: "Fréquence (en jours) requise pour un cycle personnalisé",
        path: ["frequencyDays"],
    });
type CreateCycleValues = z.infer<typeof createCycleSchema>;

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
    const [selectedNewMember, setSelectedNewMember] = useState<AssociationMemberWithUser | null>(null);
    const [selectedNewManager, setSelectedNewManager] = useState<AssociationMemberWithUser | null>(null);

    const { data: groupData } = useQuery({ queryKey: queryKeys.groups.detail(groupId), queryFn: () => getGroup(groupId) });
    const group = groupData?.data;

    const membersPagination = usePaginationParams("members");
    const [membersSearchInput, setMembersSearchInput] = useState(membersPagination.query);
    const debouncedMembersSearch = useDebounce(membersSearchInput, 400);
    useEffect(() => {
        if (debouncedMembersSearch !== membersPagination.query) membersPagination.setQuery(debouncedMembersSearch);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedMembersSearch]);
    useEffect(() => {
        setMembersSearchInput(membersPagination.query);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [membersPagination.query]);

    const managersPagination = usePaginationParams("managers");

    const { data: membersData, isLoading: membersLoading } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "members", membersPagination.page, membersPagination.query],
        queryFn: () => getGroupMembers(groupId, { page: membersPagination.page, limit: PAGE_SIZE, query: membersPagination.query || undefined }),
    });
    const members = membersData?.data?.data ?? [];
    const membersTotal = membersData?.data?.total ?? 0;
    const membersTotalPages = membersData?.data?.totalPages ?? 1;

    // Total réel (non filtré par la recherche) des membres — sert uniquement à calculer la
    // prochaine position de rotation par défaut dans "Ajouter un membre". `membersTotal`
    // ci-dessus reflète la recherche/pagination affichée et ne convient pas à cet usage : si un
    // filtre est actif au moment d'ouvrir le formulaire, il donnerait une position déjà prise.
    const { data: membersCountData } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "members", "count"],
        queryFn: () => getGroupMembers(groupId, { limit: 1 }),
    });
    const membersTrueTotal = membersCountData?.data?.total ?? 0;

    const { data: managersData, isLoading: managersLoading } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "managers", managersPagination.page],
        queryFn: () => getGroupManagers(groupId, { page: managersPagination.page, limit: PAGE_SIZE }),
    });
    const managers = managersData?.data?.data ?? [];
    const managersTotal = managersData?.data?.total ?? 0;
    const managersTotalPages = managersData?.data?.totalPages ?? 1;

    // Vérification "suis-je gestionnaire de ce groupe" — distincte de la liste paginée du
    // Gestionnaires, volontairement fetchée large (100) pour rester correcte même si la
    // page affichée dans l'onglet est ailleurs (sinon un gestionnaire non listé sur la page
    // courante se verrait à tort refuser les actions réservées aux gestionnaires).
    const { data: managersCheckData } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "managers", "check"],
        queryFn: () => getGroupManagers(groupId, { limit: 100 }),
    });
    const managersForCheck = managersCheckData?.data?.data ?? [];

    // Le backend restreint déjà tout via AssociationRoleGuard/GroupRoleGuard — ce gating
    // frontend est une commodité UX, pas la couche de sécurité réelle.
    const currentUser = useAuthStore((s) => s.user);
    const associationRoles = useAuthStore((s) => s.associationRoles);
    const myAssocRole = group ? associationRoles[group.associationId] : undefined;
    const canManage = myAssocRole === "PRESIDENT";
    const isGroupManager = managersForCheck.some((m) => m.userId === currentUser?.id);
    // "Ajouter un membre" est autorisé PRESIDENT+GROUP_MANAGER côté backend (@GroupAccess allow:
    // ['PRESIDENT','GROUP_MANAGER']) — mais PATCH (réglages), assigner/révoquer un gestionnaire
    // restent PRESIDENT uniquement (voir groups.controller.ts), donc gate sur `canManage` seul.
    const canManageGroup = canManage || (myAssocRole === "GESTIONNAIRE" && isGroupManager);
    const isMobile = useIsMobile();
    const sheetSide = isMobile ? "bottom" : "right";

    // payoutOrder est z.coerce.number() — pas de générique explicite, voir plus haut.
    const memberForm = useForm({ resolver: zodResolver(addMemberSchema), defaultValues: { userId: "", payoutOrder: membersTotal + 1 } });
    const { mutate: submitMember, isPending: memberPending } = useMutation({
        mutationFn: (values: AddMemberValues) => addGroupMember(groupId, values),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success("Membre ajouté à la tontine");
                queryClient.invalidateQueries({ queryKey: [...queryKeys.groups.detail(groupId), "members"] });
                setMemberSheetOpen(false);
                memberForm.reset();
                setSelectedNewMember(null);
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
                setSelectedNewManager(null);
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

    const { mutate: removeMember } = useMutation({
        mutationFn: (groupMemberId: string) => removeGroupMember(groupId, groupMemberId),
        onSuccess: () => {
            toast.success("Membre retiré de la tontine");
            queryClient.invalidateQueries({ queryKey: [...queryKeys.groups.detail(groupId), "members"] });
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
        <PageTransition className="space-y-6 pb-safe md:pb-0">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between stagger-item">
                <div className="flex items-center gap-3">
                    <BackButton />
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">{group.name}</h1>
                        <p className="text-sm text-muted-foreground">{group.description || "Aucune description"}</p>
                    </div>
                </div>
                <Button onClick={() => router.push(`/groups/${groupId}/rounds`)}>
                    <Grid3x3 className="h-4 w-4" />
                    Grille de pointage
                </Button>
            </div>

            <Tabs defaultValue="cycle" className="stagger-item">
                <TabsIconList items={groupTabIcons} />
                <TabsList className="hidden md:flex">
                    <TabsTrigger value="cycle">Ronde</TabsTrigger>
                    <TabsTrigger value="settings">Réglages</TabsTrigger>
                    <TabsTrigger value="members">Membres</TabsTrigger>
                    <TabsTrigger value="managers">Gestionnaires</TabsTrigger>
                </TabsList>

                <TabsContent value="cycle" className="mt-4">
                    <CycleTab groupId={groupId} canManage={canManage} canManageGroup={canManageGroup} sheetSide={sheetSide} />
                </TabsContent>

                <TabsContent value="settings" className="mt-4">
                    <GroupSettingsForm group={group} groupId={groupId} canEdit={canManageGroup} />
                </TabsContent>

                <TabsContent value="members" className="space-y-4 mt-4">
                    {canManageGroup && (
                        <div className="flex justify-end">
                            <Sheet
                                open={memberSheetOpen}
                                onOpenChange={(open) => {
                                    setMemberSheetOpen(open);
                                    if (open) {
                                        // Recalculé à l'ouverture sur le total réel (pas celui, potentiellement
                                        // filtré, affiché dans le tableau) — évite un conflit de position au submit.
                                        memberForm.setValue("payoutOrder", membersTrueTotal + 1);
                                    } else {
                                        setSelectedNewMember(null);
                                        memberForm.reset();
                                    }
                                }}
                            >
                                <SheetTrigger asChild>
                                    <Button>
                                        <Plus className="h-4 w-4" />
                                        Ajouter un membre
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side={sheetSide}>
                                    <SheetHeader>
                                        <SheetTitle>Ajouter un membre à la tontine</SheetTitle>
                                    </SheetHeader>
                                    <Form {...memberForm}>
                                        <form onSubmit={memberForm.handleSubmit((v) => submitMember(v))} className="space-y-4 px-4">
                                            <FormField
                                                control={memberForm.control}
                                                name="userId"
                                                render={() => (
                                                    <FormItem>
                                                        <FormLabel>Membre de l&apos;association</FormLabel>
                                                        <FormControl>
                                                            <MemberSearchPicker
                                                                associationId={group?.associationId ?? ""}
                                                                excludeUserIds={members.map((m) => m.userId)}
                                                                selected={selectedNewMember ? { fullName: selectedNewMember.user.fullName, phone: selectedNewMember.user.phone } : null}
                                                                onSelect={(m) => {
                                                                    setSelectedNewMember(m);
                                                                    memberForm.setValue("userId", m.userId, { shouldValidate: true });
                                                                }}
                                                                onClear={() => {
                                                                    setSelectedNewMember(null);
                                                                    memberForm.setValue("userId", "", { shouldValidate: true });
                                                                }}
                                                            />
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
                    )}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Rechercher un membre..."
                            value={membersSearchInput}
                            onChange={(e) => setMembersSearchInput(e.target.value)}
                            className="pl-9"
                        />
                    </div>
                    <div className="space-y-2 md:hidden">
                        {membersLoading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-[72px] w-full rounded-2xl skeleton-shimmer" />)}
                        {!membersLoading && members.length === 0 && (
                            <p className="text-sm text-muted-foreground text-center py-10">Aucun membre dans cette tontine.</p>
                        )}
                        {members.map((m) => (
                            <div key={m.id} className="rounded-2xl border border-border bg-card/50 p-4 flex items-center gap-3 hover-lift">
                                <div className="h-9 w-9 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">
                                    {m.payoutOrder}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-foreground truncate">{m.user.fullName}</p>
                                    <p className="text-xs text-muted-foreground">{m.user.phone || "—"}</p>
                                </div>
                                <Badge variant={m.status === "ACTIVE" ? "default" : "outline"}>{m.status}</Badge>
                                {canManageGroup && m.status === "ACTIVE" && (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                                                <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem className="text-red-600" onClick={() => removeMember(m.id)}>
                                                <UserMinus className="mr-2 h-4 w-4" /> Retirer
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="hidden md:block">
                        <GenericTable
                            columns={memberColumns}
                            data={members}
                            loading={membersLoading}
                            emptyMessage="Aucun membre dans cette tontine."
                            actions={
                                canManageGroup
                                    ? [{ icon: UserMinus, label: "Retirer", value: "remove", variant: "destructive", disabled: (row: GroupMemberWithUser) => row.status !== "ACTIVE" }]
                                    : undefined
                            }
                            onAction={(action, row) => {
                                if (action === "remove") removeMember(row.id);
                            }}
                        />
                    </div>
                    <TablePagination
                        page={membersPagination.page}
                        limit={PAGE_SIZE}
                        total={membersTotal}
                        totalPages={membersTotalPages}
                        onPageChange={membersPagination.setPage}
                    />
                </TabsContent>

                <TabsContent value="managers" className="space-y-4 mt-4">
                    {canManage && (
                        <div className="flex justify-end">
                            <Sheet
                                open={managerSheetOpen}
                                onOpenChange={(open) => {
                                    setManagerSheetOpen(open);
                                    if (!open) {
                                        setSelectedNewManager(null);
                                        managerForm.reset();
                                    }
                                }}
                            >
                                <SheetTrigger asChild>
                                    <Button>
                                        <Plus className="h-4 w-4" />
                                        Ajouter un gestionnaire
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side={sheetSide}>
                                    <SheetHeader>
                                        <SheetTitle>Ajouter un gestionnaire</SheetTitle>
                                    </SheetHeader>
                                    <Form {...managerForm}>
                                        <form onSubmit={managerForm.handleSubmit((v) => submitManager(v))} className="space-y-4 px-4">
                                            <FormField
                                                control={managerForm.control}
                                                name="userId"
                                                render={() => (
                                                    <FormItem>
                                                        <FormLabel>Membre de l&apos;association</FormLabel>
                                                        <FormControl>
                                                            <MemberSearchPicker
                                                                associationId={group?.associationId ?? ""}
                                                                excludeUserIds={managers.map((m) => m.userId)}
                                                                selected={selectedNewManager ? { fullName: selectedNewManager.user.fullName, phone: selectedNewManager.user.phone } : null}
                                                                onSelect={(m) => {
                                                                    setSelectedNewManager(m);
                                                                    managerForm.setValue("userId", m.userId, { shouldValidate: true });
                                                                }}
                                                                onClear={() => {
                                                                    setSelectedNewManager(null);
                                                                    managerForm.setValue("userId", "", { shouldValidate: true });
                                                                }}
                                                            />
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
                    )}
                    <div className="space-y-2 md:hidden">
                        {managersLoading && Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-[72px] w-full rounded-2xl skeleton-shimmer" />)}
                        {!managersLoading && managers.length === 0 && (
                            <p className="text-sm text-muted-foreground text-center py-10">Aucun gestionnaire assigné à cette tontine.</p>
                        )}
                        {managers.map((m) => (
                            <div key={m.id} className="rounded-2xl border border-border bg-card/50 p-4 flex items-center gap-3 hover-lift">
                                <div className="h-9 w-9 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                                    {m.user.fullName.charAt(0).toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-foreground truncate">{m.user.fullName}</p>
                                    <p className="text-xs text-muted-foreground">{m.user.phone || "—"}</p>
                                </div>
                                {canManage && (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                                                <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem className="text-red-600" onClick={() => removeManager(m.userId)}>
                                                <UserMinus className="mr-2 h-4 w-4" /> Retirer
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="hidden md:block">
                        <GenericTable
                            columns={managerColumns}
                            data={managers}
                            loading={managersLoading}
                            emptyMessage="Aucun gestionnaire assigné à cette tontine."
                            actions={canManage ? [{ icon: UserMinus, label: "Retirer", value: "remove", variant: "destructive" }] : undefined}
                            onAction={(action, row) => {
                                if (action === "remove") removeManager(row.userId);
                            }}
                        />
                    </div>
                    <TablePagination
                        page={managersPagination.page}
                        limit={PAGE_SIZE}
                        total={managersTotal}
                        totalPages={managersTotalPages}
                        onPageChange={managersPagination.setPage}
                    />
                </TabsContent>
            </Tabs>
        </PageTransition>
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
function GroupSettingsForm({ group, groupId, canEdit }: { group: Group; groupId: string; canEdit: boolean }) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const settingsForm = useForm<SettingsValues>({
        resolver: zodResolver(settingsSchema),
        defaultValues: { name: group.name, description: group.description ?? "" },
    });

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

    const { mutate: submitDelete, isPending: deletePending } = useMutation({
        mutationFn: () => deleteGroup(groupId),
        onSuccess: (res) => {
            if (res.statusCode === 200) {
                toast.success("Tontine supprimée");
                router.push(`/associations/${group.associationId}`);
            } else {
                toast.error(res.message || "Suppression impossible");
            }
        },
        onError: (err: unknown) => {
            const message = (err as { message?: string })?.message;
            toast.error(message || "Suppression impossible");
        },
    });

    return (
        <div className="max-w-lg space-y-4">
            <Card>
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
                            <p className="text-xs text-muted-foreground">
                                La configuration de la cotisation (montant, fréquence, frais, mode de bénéficiaire) se gère depuis l&apos;onglet « Ronde ».
                            </p>
                            {canEdit ? (
                                <Button type="submit" disabled={savingSettings}>
                                    {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
                                    Enregistrer
                                </Button>
                            ) : (
                                <p className="text-xs text-muted-foreground">Vous n&apos;avez pas les droits pour modifier ces réglages.</p>
                            )}
                        </form>
                    </Form>
                </CardContent>
            </Card>

            {canEdit && (
                <Card className="border-destructive/30">
                    <CardHeader>
                        <CardTitle className="text-base text-destructive">Zone de danger</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-muted-foreground mb-4">
                            Supprimer définitivement cette tontine. Impossible si des paiements ont déjà été enregistrés.
                        </p>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" disabled={deletePending}>
                                    {deletePending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                                    Supprimer la tontine
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Supprimer « {group.name} » ?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Cette action est irréversible. Tous les membres, gestionnaires et invitations liés à cette tontine seront supprimés.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                                    <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => submitDelete()}>
                                        Supprimer
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}

/**
 * Onglet "Ronde" : affiche le cycle de cotisation en cours (montant, fréquence, mode de
 * bénéficiaire, tours restants, date de fin estimée, prochain bénéficiaire) avec un bouton de
 * clôture, ou le formulaire de création s'il n'y a pas de ronde ACTIVE — jamais les deux à la
 * fois (une seule ronde active par groupe, imposé côté backend par CyclesService.create).
 */
function CycleTab({
    groupId,
    canManage,
    canManageGroup,
    sheetSide,
}: {
    groupId: string;
    canManage: boolean;
    canManageGroup: boolean;
    sheetSide: "bottom" | "right";
}) {
    const queryClient = useQueryClient();
    const [createOpen, setCreateOpen] = useState(false);

    const { data: cyclesData, isLoading: cyclesLoading } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "cycles"],
        queryFn: () => getCycles(groupId),
    });
    const latestCycle = cyclesData?.data?.[0];
    const isActive = latestCycle?.status === "ACTIVE";

    const { data: cycleDetailData, isLoading: detailLoading } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "cycles", latestCycle?.id],
        queryFn: () => getCycle(latestCycle!.id),
        enabled: !!latestCycle && isActive,
    });
    const detail = cycleDetailData?.data;

    const invalidateCycles = () => {
        queryClient.invalidateQueries({ queryKey: [...queryKeys.groups.detail(groupId), "cycles"] });
        queryClient.invalidateQueries({ queryKey: [...queryKeys.groups.detail(groupId), "members"] });
    };

    const cycleForm = useForm<CreateCycleValues>({
        resolver: zodResolver(createCycleSchema),
        defaultValues: { cycleType: "MONTHLY", amountPerCycle: 10000, startDate: "", feeType: "NONE", feeValue: 0, beneficiaryMode: "MANUAL" },
    });
    const watchCycle = cycleForm.watch("cycleType");
    const watchFeeType = cycleForm.watch("feeType");

    const { mutate: submitCycle, isPending: cyclePending } = useMutation({
        mutationFn: (values: CreateCycleValues) => createCycle(groupId, values),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success("Ronde créée");
                invalidateCycles();
                setCreateOpen(false);
                cycleForm.reset();
            } else {
                toast.error(res.message || "Erreur lors de la création");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const { mutate: submitClose, isPending: closePending } = useMutation({
        mutationFn: () => closeCycle(latestCycle!.id),
        onSuccess: (res) => {
            if (res.statusCode === 200) {
                toast.success("Ronde clôturée");
                invalidateCycles();
            } else {
                toast.error(res.message || "Impossible de clôturer — des tours restent en cours");
            }
        },
        onError: (err: unknown) => {
            const message = (err as { message?: string })?.message;
            toast.error(message || "Impossible de clôturer — des tours restent en cours");
        },
    });

    if (cyclesLoading) return <Skeleton className="h-40 w-full max-w-lg skeleton-shimmer" />;

    if (!isActive) {
        return (
            <Card className="max-w-lg">
                <CardHeader>
                    <CardTitle className="text-base">Aucune ronde en cours</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                        {latestCycle ? "La dernière ronde est clôturée." : "Cette tontine n'a pas encore de ronde."} Créez-en une pour démarrer les cotisations.
                    </p>
                    {canManageGroup && (
                        <Sheet open={createOpen} onOpenChange={setCreateOpen}>
                            <SheetTrigger asChild>
                                <Button>
                                    <Plus className="h-4 w-4" />
                                    Créer une ronde
                                </Button>
                            </SheetTrigger>
                            <SheetContent side={sheetSide} className="overflow-y-auto">
                                <SheetHeader>
                                    <SheetTitle>Créer une ronde</SheetTitle>
                                </SheetHeader>
                                <Form {...cycleForm}>
                                    <form onSubmit={cycleForm.handleSubmit((v) => submitCycle(v))} className="space-y-4 px-4 pb-4">
                                        <FormField
                                            control={cycleForm.control}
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
                                                control={cycleForm.control}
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
                                            control={cycleForm.control}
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
                                            control={cycleForm.control}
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
                                            control={cycleForm.control}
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
                                                control={cycleForm.control}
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
                                        <FormField
                                            control={cycleForm.control}
                                            name="beneficiaryMode"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Mode de bénéficiaire</FormLabel>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger className="w-full">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {Object.entries(beneficiaryModeLabel).map(([value, label]) => (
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
                                        <p className="text-xs text-muted-foreground">
                                            Le nombre de tours est automatiquement égal au nombre de membres actifs de la tontine.
                                        </p>
                                        <SheetFooter className="px-0">
                                            <Button type="submit" disabled={cyclePending} className="w-full">
                                                {cyclePending && <Loader2 className="h-4 w-4 animate-spin" />}
                                                Créer la ronde
                                            </Button>
                                        </SheetFooter>
                                    </form>
                                </Form>
                            </SheetContent>
                        </Sheet>
                    )}
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="max-w-lg">
            <CardHeader>
                <CardTitle className="text-base flex items-center justify-between">
                    Ronde n°{latestCycle!.cycleNumber}
                    <Badge>{beneficiaryModeLabel[latestCycle!.beneficiaryMode]}</Badge>
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {detailLoading || !detail ? (
                    <Skeleton className="h-32 w-full skeleton-shimmer" />
                ) : (
                    <>
                        <div className="rounded-lg border border-border bg-card/50 divide-y divide-border">
                            <CycleRow label="Cotisation" value={`${detail.amountPerCycle.toLocaleString("fr-FR")} F · ${cycleLabel[detail.cycleType]}`} />
                            <CycleRow
                                label="Frais"
                                value={detail.feeType === "NONE" ? "Aucun" : `${feeLabel[detail.feeType]} · ${detail.feeValue.toLocaleString("fr-FR")}${detail.feeType === "PERCENTAGE" ? "%" : " F"}`}
                            />
                            <CycleRow label="Tours restants" value={`${detail.remainingTours} / ${detail.totalTours}`} />
                            <CycleRow label="Fin estimée" value={new Date(detail.estimatedEndDate).toLocaleDateString("fr-FR")} />
                            <div className="flex items-center justify-between px-4 py-3">
                                <div>
                                    <p className="text-sm text-muted-foreground">Prochain bénéficiaire</p>
                                    <p className="font-medium text-foreground">{detail.nextBeneficiary ? detail.nextBeneficiary.user.fullName : "—"}</p>
                                </div>
                                {canManageGroup && detail.beneficiaryMode === "MANUAL" && detail.nextBeneficiary && (
                                    <NextBeneficiarySheet
                                        cycleId={detail.id}
                                        groupId={groupId}
                                        currentBeneficiaryUserId={detail.nextBeneficiary.userId}
                                        sheetSide={sheetSide}
                                        onSuccess={invalidateCycles}
                                    />
                                )}
                            </div>
                        </div>
                        {canManageGroup && (
                            <div className="grid grid-cols-2 gap-2">
                                <CycleEditSheet
                                    cycleId={detail.id}
                                    amountPerCycle={detail.amountPerCycle}
                                    feeType={detail.feeType}
                                    feeValue={detail.feeValue}
                                    beneficiaryMode={detail.beneficiaryMode}
                                    sheetSide={sheetSide}
                                    onSuccess={invalidateCycles}
                                />
                                <FeeEditSheet
                                    cycleId={detail.id}
                                    feeType={detail.feeType}
                                    feeValue={detail.feeValue}
                                    sheetSide={sheetSide}
                                    onSuccess={invalidateCycles}
                                />
                            </div>
                        )}
                        {canManage && (
                            <Button variant="outline" className="w-full" disabled={closePending} onClick={() => submitClose()}>
                                {closePending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                                Clôturer la ronde
                            </Button>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
}

const feeEditSchema = z.object({
    feeType: z.enum(["NONE", "FIXED", "PERCENTAGE"]),
    feeValue: z.number().min(0).optional(),
});
type FeeEditValues = z.infer<typeof feeEditSchema>;

/**
 * Formulaire d'édition des frais extrait en composant à part, monté uniquement une fois le
 * cycle chargé (props non-nullables) — même raison que GroupSettingsForm : peupler un <Select>
 * Radix de façon asynchrone après le montage n'est pas fiable dans cette codebase.
 */
function FeeEditSheet({
    cycleId,
    feeType,
    feeValue,
    sheetSide,
    onSuccess,
}: {
    cycleId: string;
    feeType: FeeType;
    feeValue: number;
    sheetSide: "bottom" | "right";
    onSuccess: () => void;
}) {
    const [open, setOpen] = useState(false);
    const feeForm = useForm<FeeEditValues>({ resolver: zodResolver(feeEditSchema), defaultValues: { feeType, feeValue } });
    const watchFeeEditType = feeForm.watch("feeType");

    const { mutate: submitFee, isPending: feePending } = useMutation({
        mutationFn: (values: FeeEditValues) => updateCycleFee(cycleId, { feeType: values.feeType, feeValue: values.feeValue ?? 0 }),
        onSuccess: (res) => {
            if (res.statusCode === 200) {
                toast.success("Frais mis à jour");
                onSuccess();
                setOpen(false);
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button variant="outline" className="w-full">
                    <Percent className="h-4 w-4" />
                    Modifier les frais
                </Button>
            </SheetTrigger>
            <SheetContent side={sheetSide}>
                <SheetHeader>
                    <SheetTitle>Modifier les frais de la ronde</SheetTitle>
                </SheetHeader>
                <Form {...feeForm}>
                    <form onSubmit={feeForm.handleSubmit((v) => submitFee(v))} className="space-y-4 px-4">
                        <FormField
                            control={feeForm.control}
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
                        {watchFeeEditType !== "NONE" && (
                            <FormField
                                control={feeForm.control}
                                name="feeValue"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{watchFeeEditType === "FIXED" ? "Montant du frais" : "Pourcentage (%)"}</FormLabel>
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
                            S&apos;applique aux tours pas encore entamés (aucun versement enregistré).
                        </p>
                        <SheetFooter className="px-0">
                            <Button type="submit" disabled={feePending} className="w-full">
                                {feePending && <Loader2 className="h-4 w-4 animate-spin" />}
                                Enregistrer
                            </Button>
                        </SheetFooter>
                    </form>
                </Form>
            </SheetContent>
        </Sheet>
    );
}

const cycleEditSchema = z.object({
    amountPerCycle: z.number().positive("Le montant doit être positif"),
    feeType: z.enum(["NONE", "FIXED", "PERCENTAGE"]),
    feeValue: z.number().min(0).optional(),
    beneficiaryMode: z.enum(["MANUAL", "AUTOMATIC"]),
});
type CycleEditValues = z.infer<typeof cycleEditSchema>;

/**
 * Édition complète de la ronde (montant, frais, mode de bénéficiaire) — le quick-edit des
 * frais seul (FeeEditSheet) reste disponible séparément pour l'usage courant.
 */
function CycleEditSheet({
    cycleId,
    amountPerCycle,
    feeType,
    feeValue,
    beneficiaryMode,
    sheetSide,
    onSuccess,
}: {
    cycleId: string;
    amountPerCycle: number;
    feeType: FeeType;
    feeValue: number;
    beneficiaryMode: BeneficiaryMode;
    sheetSide: "bottom" | "right";
    onSuccess: () => void;
}) {
    const [open, setOpen] = useState(false);
    const form = useForm<CycleEditValues>({
        resolver: zodResolver(cycleEditSchema),
        defaultValues: { amountPerCycle, feeType, feeValue, beneficiaryMode },
    });
    const watchFeeType = form.watch("feeType");

    const { mutate: submit, isPending } = useMutation({
        mutationFn: (values: CycleEditValues) => updateCycle(cycleId, { ...values, feeValue: values.feeValue ?? 0 }),
        onSuccess: (res) => {
            if (res.statusCode === 200) {
                toast.success("Ronde mise à jour");
                onSuccess();
                setOpen(false);
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button variant="outline" className="w-full">
                    <Pencil className="h-4 w-4" />
                    Modifier la ronde
                </Button>
            </SheetTrigger>
            <SheetContent side={sheetSide}>
                <SheetHeader>
                    <SheetTitle>Modifier la ronde</SheetTitle>
                </SheetHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit((v) => submit(v))} className="space-y-4 px-4">
                        <FormField
                            control={form.control}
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
                            control={form.control}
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
                                control={form.control}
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
                        <FormField
                            control={form.control}
                            name="beneficiaryMode"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Mode de bénéficiaire</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger className="w-full">
                                                <SelectValue />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {Object.entries(beneficiaryModeLabel).map(([value, label]) => (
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
                        <p className="text-xs text-muted-foreground">
                            Le montant et les frais ne s&apos;appliquent qu&apos;aux tours pas encore entamés.
                        </p>
                        <SheetFooter className="px-0">
                            <Button type="submit" disabled={isPending} className="w-full">
                                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                Enregistrer
                            </Button>
                        </SheetFooter>
                    </form>
                </Form>
            </SheetContent>
        </Sheet>
    );
}

/**
 * Choix manuel du bénéficiaire du prochain tour — n'apparaît que si la ronde est en mode
 * MANUAL (voir CyclesService.setNextBeneficiary : en AUTOMATIC l'ordre suit joinedAt, rien à
 * écraser). Filtre nom/téléphone appliqué côté client sur les membres actifs déjà chargés.
 */
function NextBeneficiarySheet({
    cycleId,
    groupId,
    currentBeneficiaryUserId,
    sheetSide,
    onSuccess,
}: {
    cycleId: string;
    groupId: string;
    currentBeneficiaryUserId?: string;
    sheetSide: "bottom" | "right";
    onSuccess: () => void;
}) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const { data, isLoading } = useQuery({
        queryKey: [...queryKeys.groups.detail(groupId), "members", "eligible-beneficiary"],
        queryFn: () => getGroupMembers(groupId, { limit: 100 }),
        enabled: open,
    });
    const eligibleMembers = (data?.data?.data ?? []).filter((m) => m.status === "ACTIVE");
    const filtered = eligibleMembers.filter((m) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return m.user.fullName.toLowerCase().includes(q) || (m.user.phone ?? "").toLowerCase().includes(q);
    });

    const { mutate: submit, isPending } = useMutation({
        mutationFn: () => setCycleNextBeneficiary(cycleId, selectedId as string),
        onSuccess: (res) => {
            if (res.statusCode === 200) {
                toast.success("Prochain bénéficiaire mis à jour");
                onSuccess();
                setOpen(false);
                setSelectedId(null);
                setSearch("");
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    return (
        <Sheet
            open={open}
            onOpenChange={(o) => {
                setOpen(o);
                if (!o) {
                    setSelectedId(null);
                    setSearch("");
                }
            }}
        >
            <SheetTrigger asChild>
                <Button variant="outline" size="sm">
                    <Pencil className="h-3.5 w-3.5" />
                    Modifier
                </Button>
            </SheetTrigger>
            <SheetContent side={sheetSide}>
                <SheetHeader>
                    <SheetTitle>Choisir le prochain bénéficiaire</SheetTitle>
                </SheetHeader>
                <div className="space-y-3 px-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Nom ou téléphone..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9"
                        />
                    </div>
                    <div className="max-h-72 overflow-y-auto rounded-md border border-border divide-y divide-border">
                        {isLoading && <div className="p-3 text-sm text-muted-foreground">Chargement...</div>}
                        {!isLoading && filtered.length === 0 && (
                            <div className="p-3 text-sm text-muted-foreground">Aucun membre actif ne correspond.</div>
                        )}
                        {!isLoading &&
                            filtered.map((m) => (
                                <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => setSelectedId(m.id)}
                                    className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-muted/60 transition-colors ${selectedId === m.id ? "bg-primary/10" : ""
                                        }`}
                                >
                                    <div>
                                        <p className="text-sm font-medium text-foreground">{m.user.fullName}</p>
                                        <p className="text-xs text-muted-foreground">{m.user.phone || "—"}</p>
                                    </div>
                                    {m.userId === currentBeneficiaryUserId && <Badge variant="outline">Actuel</Badge>}
                                </button>
                            ))}
                    </div>
                </div>
                <SheetFooter className="px-4">
                    <Button type="button" className="w-full" disabled={!selectedId || isPending} onClick={() => submit()}>
                        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                        Valider
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}

function CycleRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-semibold text-foreground">{value}</span>
        </div>
    );
}
