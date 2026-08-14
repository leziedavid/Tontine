"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ColumnDef } from "@tanstack/react-table";
import { Loader2, Plus, UserMinus, Shield, Pencil, Copy, Ban, MoreHorizontal, Landmark, Link2, ChevronRight, Gift, ArrowUpRight, Receipt, Percent, History as HistoryIcon, Search, Wallet as WalletIcon, Users, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent, TabsIconList, type TabIconItem } from "@/components/ui/tabs";
import { BalanceCard } from "@/components/ui/balance-card";
import { StatTile } from "@/components/ui/stat-tile";
import { TransactionRow } from "@/components/ui/transaction-row";
import { SectionHeader } from "@/components/ui/section-header";
import { PageTransition } from "@/components/ui/page-transition";
import BackButton from "@/components/ui/back-button";
import { TablePagination } from "@/components/ui/table/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { GenericTable } from "@/components/ui/table/table";
import { InputPhone } from "@/components/ui/InputPhone";
import { CreateMemberChoiceDialog } from "@/components/associations/create-member-choice-dialog";
import { BulkAddMembersSheet } from "@/components/associations/bulk-add-members-sheet";
import { ImportMembersSheet } from "@/components/associations/import-members-sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePaginationParams } from "@/hooks/usePaginationParams";
import { useDebounce } from "@/hooks/useDebounce";
import {
    getAssociation,
    updateAssociation,
    getAssociationMembers,
    addAssociationMember,
    updateAssociationMember,
    createAssociationManager,
    createAssociationMemberAccount,
    updateAssociationMemberProfile,
    getInvitations,
    createInvitation,
    revokeInvitation,
    getGroups,
    createGroup,
    getAssociationWallet,
    getAssociationWalletTransactions,
} from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { Association, AssociationMemberWithUser, AssociationRole, Group, InvitationWithRelations, WalletTransaction } from "@/types/interface";

const roleLabel: Record<string, string> = { PRESIDENT: "Président", GESTIONNAIRE: "Gestionnaire", MEMBRE: "Membre" };
const PAGE_SIZE = 10;

const addMemberSchema = z.object({
    userId: z.string().min(1, "Identifiant utilisateur requis"),
    role: z.enum(["PRESIDENT", "GESTIONNAIRE", "MEMBRE"]),
});
type AddMemberValues = z.infer<typeof addMemberSchema>;

// Le groupe n'est plus qu'un conteneur (nom, membres, gestionnaires) — la configuration de
// cotisation (montant, fréquence, mode de bénéficiaire) se fait séparément via l'onglet
// "Ronde" une fois le groupe créé (voir groups/[id]/page.tsx).
const createGroupSchema = z.object({
    name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
    description: z.string().optional(),
});
type CreateGroupValues = z.infer<typeof createGroupSchema>;

const associationSettingsSchema = z.object({
    name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
    description: z.string().optional(),
    logoUrl: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email("Email invalide").optional().or(z.literal("")),
    address: z.string().optional(),
});
type AssociationSettingsValues = z.infer<typeof associationSettingsSchema>;

export default function AssociationDetailPage() {
    const params = useParams<{ id: string }>();
    const associationId = params.id;
    const router = useRouter();
    const queryClient = useQueryClient();
    const [memberSheetOpen, setMemberSheetOpen] = useState(false);
    const [groupSheetOpen, setGroupSheetOpen] = useState(false);
    const [managerSheetOpen, setManagerSheetOpen] = useState(false);
    const [memberCreateSheetOpen, setMemberCreateSheetOpen] = useState(false);
    const [createChoiceOpen, setCreateChoiceOpen] = useState(false);
    const [bulkAddOpen, setBulkAddOpen] = useState(false);
    const [importMembersOpen, setImportMembersOpen] = useState(false);
    const [invitationSheetOpen, setInvitationSheetOpen] = useState(false);
    const [editingMember, setEditingMember] = useState<AssociationMemberWithUser | null>(null);
    const [roleEditMember, setRoleEditMember] = useState<AssociationMemberWithUser | null>(null);
    const [selectedRole, setSelectedRole] = useState<AssociationRole>("MEMBRE");
    const [generatedLink, setGeneratedLink] = useState("");
    const isMobile = useIsMobile();
    const sheetSide = isMobile ? "bottom" : "right";

    // Formulaires de création directe (gestionnaire/membre) : mêmes composants InputPhone que
    // Register, état local plutôt que react-hook-form (InputPhone gère indicatif+phone ensemble,
    // pas un simple value/onChange compatible avec FormField).
    const [managerFullName, setManagerFullName] = useState("");
    const [managerIndicatif, setManagerIndicatif] = useState("+225");
    const [managerPhone, setManagerPhone] = useState("");

    const [newMemberFullName, setNewMemberFullName] = useState("");
    const [newMemberIndicatif, setNewMemberIndicatif] = useState("+225");
    const [newMemberPhone, setNewMemberPhone] = useState("");
    const [newMemberGroupId, setNewMemberGroupId] = useState<string>("__none__");

    const [editFullName, setEditFullName] = useState("");
    const [editIndicatif, setEditIndicatif] = useState("+225");
    const [editPhone, setEditPhone] = useState("");
    const [editEmail, setEditEmail] = useState("");

    const [invitationGroupId, setInvitationGroupId] = useState<string>("__none__");
    const [invitationExpiresAt, setInvitationExpiresAt] = useState("");
    const [invitationMaxUses, setInvitationMaxUses] = useState("");

    const { data: assocData } = useQuery({
        queryKey: queryKeys.associations.detail(associationId),
        queryFn: () => getAssociation(associationId),
    });
    const association = assocData?.data;
    const canManage = association?.myRole === "PRESIDENT";

    // Trois listes indépendantes sur cette page — chacune sa propre pagination/recherche
    // namespacée dans l'URL (groupsPage/groupsQ, membersPage/membersQ, invitationsPage).
    const groupsPagination = usePaginationParams("groups");
    const [groupsSearchInput, setGroupsSearchInput] = useState(groupsPagination.query);
    const debouncedGroupsSearch = useDebounce(groupsSearchInput, 400);
    useEffect(() => {
        if (debouncedGroupsSearch !== groupsPagination.query) groupsPagination.setQuery(debouncedGroupsSearch);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedGroupsSearch]);
    useEffect(() => {
        setGroupsSearchInput(groupsPagination.query);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [groupsPagination.query]);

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

    const invitationsPagination = usePaginationParams("invitations");

    const { data: membersData, isLoading: membersLoading } = useQuery({
        queryKey: [...queryKeys.associations.detail(associationId), "members", membersPagination.page, membersPagination.query],
        queryFn: () => getAssociationMembers(associationId, { page: membersPagination.page, limit: PAGE_SIZE, query: membersPagination.query || undefined }),
        enabled: canManage || association?.myRole === "GESTIONNAIRE",
    });
    const members = membersData?.data?.data ?? [];
    const membersTotal = membersData?.data?.total ?? 0;
    const membersTotalPages = membersData?.data?.totalPages ?? 1;

    const { data: groupsData, isLoading: groupsLoading } = useQuery({
        queryKey: [...queryKeys.associations.detail(associationId), "groups", groupsPagination.page, groupsPagination.query],
        queryFn: () => getGroups(associationId, { page: groupsPagination.page, limit: PAGE_SIZE, query: groupsPagination.query || undefined }),
    });
    const groups = groupsData?.data?.data ?? [];
    const groupsTotal = groupsData?.data?.total ?? 0;
    const groupsTotalPages = groupsData?.data?.totalPages ?? 1;

    const { data: invitationsData, isLoading: invitationsLoading } = useQuery({
        queryKey: [...queryKeys.associations.detail(associationId), "invitations", invitationsPagination.page],
        queryFn: () => getInvitations(associationId, { page: invitationsPagination.page, limit: PAGE_SIZE }),
        enabled: canManage || association?.myRole === "GESTIONNAIRE",
    });
    const invitations = invitationsData?.data?.data ?? [];
    const invitationsTotal = invitationsData?.data?.total ?? 0;
    const invitationsTotalPages = invitationsData?.data?.totalPages ?? 1;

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

    // Un seul mutateur pour statut ET rôle — même endpoint/guard backend (PATCH .../members/:id,
    // @AssociationRoles(['PRESIDENT'])) que "Retirer"/"Éditer" déjà en place, aucune nouvelle
    // logique d'autorisation introduite. Le backend rejette déjà la rétrogradation du
    // propriétaire (doit rester PRESIDENT) — on relaie simplement son message d'erreur.
    const { mutate: changeRole, isPending: changeRolePending } = useMutation({
        mutationFn: ({ memberId, status, role }: { memberId: string; status?: "SUSPENDED" | "ACTIVE" | "REMOVED"; role?: AssociationRole }) =>
            updateAssociationMember(associationId, memberId, { status, role }),
        onSuccess: (res) => {
            if (res.statusCode === 200) {
                toast.success("Membre mis à jour");
                queryClient.invalidateQueries({ queryKey: [...queryKeys.associations.detail(associationId), "members"] });
                setRoleEditMember(null);
            } else {
                toast.error(res.message || "Action impossible");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const invalidateMembers = () => queryClient.invalidateQueries({ queryKey: [...queryKeys.associations.detail(associationId), "members"] });

    const { mutate: submitManager, isPending: managerPending } = useMutation({
        mutationFn: () =>
            createAssociationManager(associationId, { fullName: managerFullName, indicatif: managerIndicatif, phone: managerPhone }),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success("Gestionnaire créé — connexion avec son numéro et le code 1234");
                invalidateMembers();
                setManagerSheetOpen(false);
                setManagerFullName("");
                setManagerPhone("");
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const { mutate: submitNewMember, isPending: newMemberPending } = useMutation({
        mutationFn: () =>
            createAssociationMemberAccount(associationId, {
                fullName: newMemberFullName,
                indicatif: newMemberIndicatif,
                phone: newMemberPhone,
                groupId: newMemberGroupId === "__none__" ? undefined : newMemberGroupId,
            }),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success("Membre créé — connexion avec son numéro et le code 1234");
                invalidateMembers();
                setMemberCreateSheetOpen(false);
                setNewMemberFullName("");
                setNewMemberPhone("");
                setNewMemberGroupId("__none__");
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const { mutate: submitEditProfile, isPending: editProfilePending } = useMutation({
        mutationFn: () => {
            if (!editingMember) throw new Error("Aucun membre sélectionné");
            return updateAssociationMemberProfile(associationId, editingMember.id, {
                fullName: editFullName || undefined,
                indicatif: editIndicatif || undefined,
                phone: editPhone || undefined,
                email: editEmail || undefined,
            });
        },
        onSuccess: (res) => {
            if (res.statusCode === 200) {
                toast.success("Profil mis à jour");
                invalidateMembers();
                setEditingMember(null);
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const invalidateInvitations = () => queryClient.invalidateQueries({ queryKey: [...queryKeys.associations.detail(associationId), "invitations"] });

    const { mutate: submitInvitation, isPending: invitationPending } = useMutation({
        mutationFn: () =>
            createInvitation(associationId, {
                groupId: invitationGroupId === "__none__" ? undefined : invitationGroupId,
                expiresAt: invitationExpiresAt || undefined,
                maxUses: invitationMaxUses ? Number(invitationMaxUses) : undefined,
            }),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success("Lien d'invitation créé");
                setGeneratedLink(`${window.location.origin}/invite/${res.data.token}`);
                invalidateInvitations();
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const { mutate: doRevokeInvitation } = useMutation({
        mutationFn: (invitationId: string) => revokeInvitation(associationId, invitationId),
        onSuccess: () => {
            toast.success("Invitation révoquée");
            invalidateInvitations();
        },
        onError: () => toast.error("Action impossible"),
    });

    const copyLink = (token: string) => {
        navigator.clipboard.writeText(`${window.location.origin}/invite/${token}`);
        toast.success("Lien copié");
    };

    const invitationStatus = (inv: InvitationWithRelations): { label: string; variant: "default" | "outline" | "destructive" } => {
        if (inv.revoked) return { label: "Révoquée", variant: "destructive" };
        if (inv.expiresAt && new Date(inv.expiresAt) < new Date()) return { label: "Expirée", variant: "outline" };
        if (inv.maxUses != null && inv.useCount >= inv.maxUses) return { label: "Complète", variant: "outline" };
        return { label: "Active", variant: "default" };
    };

    // Pas de générique explicite ici : les champs z.coerce.number() font diverger le type
    // d'entrée (avant coercion) du type de sortie du schéma zod, et forcer le générique de
    // useForm() au type de sortie casse l'inférence interne du resolver. Laisser TS inférer
    // depuis zodResolver(schema) résout ce conflit (friction connue zod v4 + @hookform/resolvers v5).
    const groupForm = useForm<CreateGroupValues>({
        resolver: zodResolver(createGroupSchema),
        defaultValues: { name: "", description: "" },
    });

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
        { accessorKey: "description", header: "Description", cell: ({ row }) => row.original.description || "—" },
        { accessorKey: "status", header: "Statut", cell: ({ row }) => <Badge variant={row.original.status === "ACTIVE" ? "default" : "outline"}>{row.original.status}</Badge> },
    ];

    // Icônes mobiles des tabs — même condition d'affichage (canManage/GESTIONNAIRE) que les
    // TabsTrigger desktop juste en dessous, purement présentation (voir TabsIconList).
    const canSeeManagementTabs = canManage || association?.myRole === "GESTIONNAIRE";
    const associationTabIcons: TabIconItem[] = [
        { value: "groups", label: "Tontines", icon: Landmark },
        ...(canSeeManagementTabs
            ? [
                  { value: "wallet", label: "Wallet", icon: WalletIcon },
                  { value: "members", label: "Membres", icon: Users },
                  { value: "invitations", label: "Invitations", icon: Link2 },
                  { value: "settings", label: "Réglages", icon: Settings },
              ]
            : []),
    ];

    if (!association) return <div className="text-muted-foreground">Chargement…</div>;

    return (
        <PageTransition className="space-y-6 pb-safe md:pb-0">
            <div className="flex items-center gap-3 stagger-item">
                <BackButton />
                <div>
                    <h1 className="text-2xl font-bold text-foreground">{association.name}</h1>
                    <p className="text-sm text-muted-foreground">{association.description || "Aucune description"}</p>
                </div>
            </div>

            <Tabs defaultValue="groups" className="stagger-item">
                <TabsIconList items={associationTabIcons} />
                <TabsList className="hidden md:flex">
                    <TabsTrigger value="groups">Tontines</TabsTrigger>
                    {(canManage || association.myRole === "GESTIONNAIRE") && <TabsTrigger value="wallet">Wallet</TabsTrigger>}
                    {(canManage || association.myRole === "GESTIONNAIRE") && <TabsTrigger value="members">Membres</TabsTrigger>}
                    {(canManage || association.myRole === "GESTIONNAIRE") && <TabsTrigger value="invitations">Invitations</TabsTrigger>}
                    {(canManage || association.myRole === "GESTIONNAIRE") && <TabsTrigger value="settings">Réglages</TabsTrigger>}
                </TabsList>

                <TabsContent value="groups" className="space-y-4 mt-4">
                    <div className="flex justify-end">
                        {(canManage || association.myRole === "GESTIONNAIRE") && (
                            <Sheet open={groupSheetOpen} onOpenChange={setGroupSheetOpen}>
                                <SheetTrigger asChild>
                                    <Button>
                                        <Plus className="h-4 w-4" />
                                        Nouvelle tontine
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side={sheetSide} className="overflow-y-auto">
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
                                                            <Input placeholder="Tontine des Amis" {...field} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={groupForm.control}
                                                name="description"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Description (optionnel)</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="Optionnel" {...field} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <p className="text-xs text-muted-foreground">
                                                La configuration de la cotisation (montant, fréquence, bénéficiaires) se fait ensuite, depuis l&apos;onglet « Ronde » de la tontine.
                                            </p>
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
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Rechercher une tontine..."
                            value={groupsSearchInput}
                            onChange={(e) => setGroupsSearchInput(e.target.value)}
                            className="pl-9"
                        />
                    </div>
                    <div className="space-y-2 md:hidden">
                        {groupsLoading && Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-[76px] w-full rounded-2xl skeleton-shimmer" />)}
                        {!groupsLoading && groups.length === 0 && (
                            <p className="text-sm text-muted-foreground text-center py-10">Aucune tontine dans cette association.</p>
                        )}
                        {groups.map((g) => (
                            <button
                                key={g.id}
                                onClick={() => router.push(`/groups/${g.id}`)}
                                className="w-full rounded-2xl border border-border bg-card/50 p-4 flex items-center gap-3 text-left hover-lift active:scale-[0.99] transition-transform"
                            >
                                <div className="h-11 w-11 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                                    <Landmark className="h-5 w-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-foreground truncate">{g.name}</p>
                                    <p className="text-xs text-muted-foreground truncate">{g.description || "Aucune description"}</p>
                                </div>
                                <Badge variant={g.status === "ACTIVE" ? "default" : "outline"}>{g.status}</Badge>
                                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                            </button>
                        ))}
                    </div>
                    <div className="hidden md:block">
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
                    </div>
                    <TablePagination
                        page={groupsPagination.page}
                        limit={PAGE_SIZE}
                        total={groupsTotal}
                        totalPages={groupsTotalPages}
                        onPageChange={groupsPagination.setPage}
                    />
                </TabsContent>

                {(canManage || association.myRole === "GESTIONNAIRE") && (
                    <TabsContent value="wallet" className="mt-4">
                        <AssociationWalletTab associationId={associationId} enabled={canManage || association.myRole === "GESTIONNAIRE"} />
                    </TabsContent>
                )}

                {(canManage || association.myRole === "GESTIONNAIRE") && (
                    <TabsContent value="members" className="space-y-4 mt-4">
                        <div className="flex flex-wrap justify-end gap-2">
                            {canManage && (
                                <Sheet open={managerSheetOpen} onOpenChange={setManagerSheetOpen}>
                                    <SheetTrigger asChild>
                                        <Button variant="outline">
                                            <Plus className="h-4 w-4" />
                                            Créer un gestionnaire
                                        </Button>
                                    </SheetTrigger>
                                    <SheetContent side={sheetSide}>
                                        <SheetHeader>
                                            <SheetTitle>Créer un gestionnaire</SheetTitle>
                                        </SheetHeader>
                                        <form
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                submitManager();
                                            }}
                                            className="space-y-4 px-4"
                                        >
                                            <div className="space-y-2">
                                                <Label>Nom complet</Label>
                                                <Input placeholder="Jean Dupont" value={managerFullName} onChange={(e) => setManagerFullName(e.target.value)} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Numéro de téléphone</Label>
                                                <InputPhone
                                                    indicatif={managerIndicatif}
                                                    phone={managerPhone}
                                                    onPhoneChange={(v) => {
                                                        setManagerIndicatif(v.indicatif);
                                                        setManagerPhone(v.phone);
                                                    }}
                                                />
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                Le gestionnaire se connectera avec ce numéro et le code par défaut 1234.
                                            </p>
                                            <SheetFooter className="px-0">
                                                <Button type="submit" disabled={managerPending} className="w-full">
                                                    {managerPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                                    Créer
                                                </Button>
                                            </SheetFooter>
                                        </form>
                                    </SheetContent>
                                </Sheet>
                            )}

                            <Button variant="outline" onClick={() => setCreateChoiceOpen(true)}>
                                <Plus className="h-4 w-4" />
                                Créer un membre
                            </Button>

                            <CreateMemberChoiceDialog
                                open={createChoiceOpen}
                                onOpenChange={setCreateChoiceOpen}
                                onChooseSingle={() => {
                                    setCreateChoiceOpen(false);
                                    setMemberCreateSheetOpen(true);
                                }}
                                onChooseBulk={() => {
                                    setCreateChoiceOpen(false);
                                    setBulkAddOpen(true);
                                }}
                                onChooseImport={() => {
                                    setCreateChoiceOpen(false);
                                    setImportMembersOpen(true);
                                }}
                            />

                            <Sheet open={memberCreateSheetOpen} onOpenChange={setMemberCreateSheetOpen}>
                                <SheetContent side={sheetSide}>
                                    <SheetHeader>
                                        <SheetTitle>Créer un membre</SheetTitle>
                                    </SheetHeader>
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            submitNewMember();
                                        }}
                                        className="space-y-4 px-4"
                                    >
                                        <div className="space-y-2">
                                            <Label>Nom complet</Label>
                                            <Input placeholder="Jean Kouassi" value={newMemberFullName} onChange={(e) => setNewMemberFullName(e.target.value)} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Numéro de téléphone</Label>
                                            <InputPhone
                                                indicatif={newMemberIndicatif}
                                                phone={newMemberPhone}
                                                onPhoneChange={(v) => {
                                                    setNewMemberIndicatif(v.indicatif);
                                                    setNewMemberPhone(v.phone);
                                                }}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Groupe (optionnel)</Label>
                                            <Select value={newMemberGroupId} onValueChange={setNewMemberGroupId}>
                                                <SelectTrigger className="w-full">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="__none__">Aucun groupe</SelectItem>
                                                    {groups.map((g) => (
                                                        <SelectItem key={g.id} value={g.id}>
                                                            {g.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Le membre se connectera avec ce numéro et le code par défaut 1234.
                                        </p>
                                        <SheetFooter className="px-0">
                                            <Button type="submit" disabled={newMemberPending} className="w-full">
                                                {newMemberPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                                Créer
                                            </Button>
                                        </SheetFooter>
                                    </form>
                                </SheetContent>
                            </Sheet>

                            <BulkAddMembersSheet
                                associationId={associationId}
                                open={bulkAddOpen}
                                onOpenChange={setBulkAddOpen}
                                groups={groups}
                                sheetSide={sheetSide}
                            />
                            <ImportMembersSheet
                                associationId={associationId}
                                open={importMembersOpen}
                                onOpenChange={setImportMembersOpen}
                                groups={groups}
                                sheetSide={sheetSide}
                            />

                            {canManage && (
                                <Sheet open={memberSheetOpen} onOpenChange={setMemberSheetOpen}>
                                    <SheetTrigger asChild>
                                        <Button>
                                            <Plus className="h-4 w-4" />
                                            Ajouter un membre
                                        </Button>
                                    </SheetTrigger>
                                    <SheetContent side={sheetSide}>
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
                            )}
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Rechercher un membre..."
                                value={membersSearchInput}
                                onChange={(e) => setMembersSearchInput(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                        {(() => {
                            const openEdit = (row: AssociationMemberWithUser) => {
                                setEditingMember(row);
                                setEditFullName(row.user.fullName);
                                setEditPhone(row.user.phone || "");
                                setEditIndicatif("+225");
                                setEditEmail(row.user.email || "");
                            };
                            const openRoleEdit = (row: AssociationMemberWithUser) => {
                                setRoleEditMember(row);
                                setSelectedRole(row.role);
                            };
                            return (
                                <>
                                    <div className="space-y-2 md:hidden">
                                        {membersLoading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-[72px] w-full rounded-2xl skeleton-shimmer" />)}
                                        {!membersLoading && members.length === 0 && (
                                            <p className="text-sm text-muted-foreground text-center py-10">Aucun membre.</p>
                                        )}
                                        {members.map((m) => (
                                            <div key={m.id} className="rounded-2xl border border-border bg-card/50 p-4 flex items-center gap-3">
                                                <div className="h-11 w-11 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                                                    {m.user.fullName.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-semibold text-foreground truncate">{m.user.fullName}</p>
                                                    <p className="text-xs text-muted-foreground">{m.user.phone || "—"}</p>
                                                </div>
                                                <Badge variant="secondary">{roleLabel[m.role]}</Badge>
                                                {canManage && (
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                                                                <MoreHorizontal className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuItem onClick={() => openEdit(m)}>
                                                                <Pencil className="mr-2 h-4 w-4" /> Éditer
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => openRoleEdit(m)}>
                                                                <Shield className="mr-2 h-4 w-4" /> Modifier le rôle
                                                            </DropdownMenuItem>
                                                            {m.role !== "MEMBRE" && (
                                                                <DropdownMenuItem onClick={() => changeRole({ memberId: m.id, role: "MEMBRE" })}>
                                                                    <Ban className="mr-2 h-4 w-4" /> Révoquer le rôle
                                                                </DropdownMenuItem>
                                                            )}
                                                            <DropdownMenuItem className="text-red-600" onClick={() => changeRole({ memberId: m.id, status: "REMOVED" })}>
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
                                            emptyMessage="Aucun membre."
                                            actions={
                                                canManage
                                                    ? [
                                                          { icon: Pencil, label: "Éditer", value: "edit" },
                                                          { icon: Shield, label: "Modifier le rôle", value: "role" },
                                                          {
                                                              icon: Ban,
                                                              label: "Révoquer le rôle",
                                                              value: "revoke",
                                                              disabled: (row: AssociationMemberWithUser) => row.role === "MEMBRE",
                                                          },
                                                          { icon: UserMinus, label: "Retirer", value: "remove", variant: "destructive" },
                                                      ]
                                                    : undefined
                                            }
                                            onAction={(action, row) => {
                                                if (action === "remove") changeRole({ memberId: row.id, status: "REMOVED" });
                                                if (action === "edit") openEdit(row);
                                                if (action === "role") openRoleEdit(row);
                                                if (action === "revoke") changeRole({ memberId: row.id, role: "MEMBRE" });
                                            }}
                                        />
                                    </div>
                                </>
                            );
                        })()}
                        <TablePagination
                            page={membersPagination.page}
                            limit={PAGE_SIZE}
                            total={membersTotal}
                            totalPages={membersTotalPages}
                            onPageChange={membersPagination.setPage}
                        />

                        <Sheet open={!!editingMember} onOpenChange={(open) => !open && setEditingMember(null)}>
                            <SheetContent side={sheetSide}>
                                <SheetHeader>
                                    <SheetTitle>Éditer le profil</SheetTitle>
                                </SheetHeader>
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        submitEditProfile();
                                    }}
                                    className="space-y-4 px-4"
                                >
                                    <div className="space-y-2">
                                        <Label>Nom complet</Label>
                                        <Input value={editFullName} onChange={(e) => setEditFullName(e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Numéro de téléphone</Label>
                                        <InputPhone
                                            indicatif={editIndicatif}
                                            phone={editPhone}
                                            onPhoneChange={(v) => {
                                                setEditIndicatif(v.indicatif);
                                                setEditPhone(v.phone);
                                            }}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Email (optionnel)</Label>
                                        <Input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
                                    </div>
                                    <SheetFooter className="px-0">
                                        <Button type="submit" disabled={editProfilePending} className="w-full">
                                            {editProfilePending && <Loader2 className="h-4 w-4 animate-spin" />}
                                            Enregistrer
                                        </Button>
                                    </SheetFooter>
                                </form>
                            </SheetContent>
                        </Sheet>

                        {/* Promotion/rétrogradation — réservé au PRESIDENT (canManage), même endpoint que
                            "Retirer"/"Éditer" ci-dessus. Le backend reste la vraie barrière : ce gating
                            frontend n'est qu'une commodité UX. */}
                        <Sheet open={!!roleEditMember} onOpenChange={(open) => !open && setRoleEditMember(null)}>
                            <SheetContent side={sheetSide}>
                                <SheetHeader>
                                    <SheetTitle>Modifier le rôle</SheetTitle>
                                </SheetHeader>
                                <div className="space-y-4 px-4">
                                    <p className="text-sm text-muted-foreground">
                                        {roleEditMember?.user.fullName} — rôle actuel :{" "}
                                        <span className="font-medium text-foreground">{roleEditMember && roleLabel[roleEditMember.role]}</span>
                                    </p>
                                    <div className="space-y-2">
                                        <Label>Nouveau rôle</Label>
                                        <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as AssociationRole)}>
                                            <SelectTrigger className="w-full">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {Object.entries(roleLabel).map(([value, label]) => (
                                                    <SelectItem key={value} value={value}>
                                                        {label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <Button
                                        className="w-full"
                                        disabled={changeRolePending || !roleEditMember}
                                        onClick={() => roleEditMember && changeRole({ memberId: roleEditMember.id, role: selectedRole })}
                                    >
                                        {changeRolePending && <Loader2 className="h-4 w-4 animate-spin" />}
                                        Confirmer
                                    </Button>
                                </div>
                            </SheetContent>
                        </Sheet>
                    </TabsContent>
                )}

                {(canManage || association.myRole === "GESTIONNAIRE") && (
                    <TabsContent value="invitations" className="space-y-4 mt-4">
                        <div className="flex justify-end">
                            <Sheet
                                open={invitationSheetOpen}
                                onOpenChange={(open) => {
                                    setInvitationSheetOpen(open);
                                    if (!open) setGeneratedLink("");
                                }}
                            >
                                <SheetTrigger asChild>
                                    <Button>
                                        <Plus className="h-4 w-4" />
                                        Générer un lien
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side={sheetSide}>
                                    <SheetHeader>
                                        <SheetTitle>Générer un lien d&apos;invitation</SheetTitle>
                                    </SheetHeader>
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            submitInvitation();
                                        }}
                                        className="space-y-4 px-4"
                                    >
                                        <div className="space-y-2">
                                            <Label>Groupe (optionnel)</Label>
                                            <Select value={invitationGroupId} onValueChange={setInvitationGroupId}>
                                                <SelectTrigger className="w-full">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="__none__">Toute l&apos;association</SelectItem>
                                                    {groups.map((g) => (
                                                        <SelectItem key={g.id} value={g.id}>
                                                            {g.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Expiration (optionnel)</Label>
                                            <Input type="date" value={invitationExpiresAt} onChange={(e) => setInvitationExpiresAt(e.target.value)} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Nombre d&apos;utilisations max (optionnel)</Label>
                                            <Input
                                                type="number"
                                                min={1}
                                                placeholder="Illimité"
                                                value={invitationMaxUses}
                                                onChange={(e) => setInvitationMaxUses(e.target.value)}
                                            />
                                        </div>
                                        <SheetFooter className="px-0 flex-col gap-3">
                                            {generatedLink && (
                                                <div className="w-full space-y-1">
                                                    <Label>Lien généré</Label>
                                                    <div className="flex gap-2">
                                                        <Input readOnly value={generatedLink} />
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="icon"
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(generatedLink);
                                                                toast.success("Lien copié");
                                                            }}
                                                        >
                                                            <Copy className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            )}
                                            <Button type="submit" disabled={invitationPending} className="w-full">
                                                {invitationPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                                Générer
                                            </Button>
                                        </SheetFooter>
                                    </form>
                                </SheetContent>
                            </Sheet>
                        </div>

                        <div className="space-y-2 md:hidden">
                            {invitationsLoading && Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-[84px] w-full rounded-2xl skeleton-shimmer" />)}
                            {!invitationsLoading && invitations.length === 0 && (
                                <p className="text-sm text-muted-foreground text-center py-10">Aucune invitation générée.</p>
                            )}
                            {invitations.map((inv) => {
                                const s = invitationStatus(inv);
                                return (
                                    <div key={inv.id} className="rounded-2xl border border-border bg-card/50 p-4 flex items-center gap-3">
                                        <div className="h-11 w-11 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                                            <Link2 className="h-5 w-5" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-foreground truncate">{inv.group?.name ?? "Toute l'association"}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {inv.useCount}/{inv.maxUses ?? "∞"} · {inv.expiresAt ? new Date(inv.expiresAt).toLocaleDateString("fr-FR") : "Jamais"}
                                            </p>
                                        </div>
                                        <Badge variant={s.variant}>{s.label}</Badge>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => copyLink(inv.token)}>
                                                    <Copy className="mr-2 h-4 w-4" /> Copier le lien
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="text-red-600" disabled={inv.revoked} onClick={() => doRevokeInvitation(inv.id)}>
                                                    <Ban className="mr-2 h-4 w-4" /> Révoquer
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="hidden md:block">
                            <GenericTable
                                columns={[
                                    {
                                        id: "group",
                                        header: "Portée",
                                        cell: ({ row }) => row.original.group?.name ?? "Toute l'association",
                                    },
                                    {
                                        id: "uses",
                                        header: "Utilisations",
                                        cell: ({ row }) => `${row.original.useCount}/${row.original.maxUses ?? "∞"}`,
                                    },
                                    {
                                        id: "expiresAt",
                                        header: "Expiration",
                                        cell: ({ row }) => (row.original.expiresAt ? new Date(row.original.expiresAt).toLocaleDateString("fr-FR") : "Jamais"),
                                    },
                                    {
                                        id: "status",
                                        header: "Statut",
                                        cell: ({ row }) => {
                                            const s = invitationStatus(row.original);
                                            return <Badge variant={s.variant}>{s.label}</Badge>;
                                        },
                                    },
                                ]}
                                data={invitations}
                                loading={invitationsLoading}
                                emptyMessage="Aucune invitation générée."
                                actions={[
                                    { icon: Copy, label: "Copier le lien", value: "copy" },
                                    { icon: Ban, label: "Révoquer", value: "revoke", variant: "destructive", disabled: (row) => row.revoked },
                                ]}
                                onAction={(action, row) => {
                                    if (action === "copy") copyLink(row.token);
                                    if (action === "revoke") doRevokeInvitation(row.id);
                                }}
                            />
                        </div>
                        <TablePagination
                            page={invitationsPagination.page}
                            limit={PAGE_SIZE}
                            total={invitationsTotal}
                            totalPages={invitationsTotalPages}
                            onPageChange={invitationsPagination.setPage}
                        />
                    </TabsContent>
                )}

                {(canManage || association.myRole === "GESTIONNAIRE") && (
                    <TabsContent value="settings" className="mt-4">
                        <AssociationSettingsForm association={association} associationId={associationId} />
                    </TabsContent>
                )}
            </Tabs>
        </PageTransition>
    );
}

function AssociationSettingsForm({ association, associationId }: { association: Association; associationId: string }) {
    const queryClient = useQueryClient();
    const settingsForm = useForm<AssociationSettingsValues>({
        resolver: zodResolver(associationSettingsSchema),
        defaultValues: {
            name: association.name,
            description: association.description ?? "",
            logoUrl: association.logoUrl ?? "",
            phone: association.phone ?? "",
            email: association.email ?? "",
            address: association.address ?? "",
        },
    });

    const { mutate: saveSettings, isPending: savingSettings } = useMutation({
        mutationFn: (values: AssociationSettingsValues) => updateAssociation(associationId, values),
        onSuccess: (res) => {
            if (res.statusCode === 200) {
                toast.success("Association mise à jour");
                queryClient.invalidateQueries({ queryKey: queryKeys.associations.detail(associationId) });
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    return (
        <Card className="max-w-lg">
            <CardHeader>
                <CardTitle className="text-base">Paramètres de l&apos;association</CardTitle>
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
                            name="logoUrl"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Logo (URL)</FormLabel>
                                    <FormControl>
                                        <Input placeholder="https://…" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={settingsForm.control}
                            name="phone"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Téléphone</FormLabel>
                                    <FormControl>
                                        <Input {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={settingsForm.control}
                            name="email"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Email</FormLabel>
                                    <FormControl>
                                        <Input type="email" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={settingsForm.control}
                            name="address"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Adresse</FormLabel>
                                    <FormControl>
                                        <Input {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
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

/**
 * Trésorerie globale de l'association (toutes tontines confondues) — vue calculée en lecture
 * seule sur Payment/Payout, jamais un nouveau solde stocké (voir WalletService backend).
 */
function AssociationWalletTab({ associationId, enabled }: { associationId: string; enabled: boolean }) {
    const txPagination = usePaginationParams("tx");
    const [txSearchInput, setTxSearchInput] = useState(txPagination.query);
    const debouncedTxSearch = useDebounce(txSearchInput, 400);
    useEffect(() => {
        if (debouncedTxSearch !== txPagination.query) txPagination.setQuery(debouncedTxSearch);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedTxSearch]);
    useEffect(() => {
        setTxSearchInput(txPagination.query);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [txPagination.query]);
    const [selectedTransaction, setSelectedTransaction] = useState<WalletTransaction | null>(null);

    const { data: walletData, isLoading: walletLoading } = useQuery({
        queryKey: queryKeys.wallet.association(associationId),
        queryFn: () => getAssociationWallet(associationId),
        enabled,
    });
    const wallet = walletData?.data;

    const { data: txData, isLoading: txLoading } = useQuery({
        queryKey: [...queryKeys.wallet.associationTransactions(associationId), txPagination.page, txPagination.query],
        queryFn: () => getAssociationWalletTransactions(associationId, { page: txPagination.page, limit: PAGE_SIZE, query: txPagination.query || undefined }),
        enabled,
    });
    const transactions = txData?.data?.data ?? [];
    const txTotal = txData?.data?.total ?? 0;
    const txTotalPages = txData?.data?.totalPages ?? 1;

    return (
        <div className="space-y-6">
            {walletLoading || !wallet ? (
                <Skeleton className="h-40 w-full rounded-3xl skeleton-shimmer" />
            ) : (
                <BalanceCard
                    label="Solde de la caisse"
                    value={`${wallet.balance.toLocaleString("fr-FR")} F`}
                    sublabel="Cotisations collectées moins cagnottes déjà distribuées, toutes tontines de l'association"
                />
            )}

            {walletLoading || !wallet ? (
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-24 w-full rounded-2xl skeleton-shimmer" />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <StatTile label="Entrées" value={`${wallet.entrees.toLocaleString("fr-FR")} F`} icon={ArrowUpRight} tone="positive" />
                    <StatTile label="Sorties" value={`${wallet.sorties.toLocaleString("fr-FR")} F`} icon={Gift} tone="negative" />
                    <StatTile label="Cotisations reçues" value={`${wallet.cotisationsRecues.toLocaleString("fr-FR")} F`} icon={Receipt} />
                    <StatTile label="Frais reçus" value={`${wallet.fraisRecus.toLocaleString("fr-FR")} F`} icon={Percent} />
                </div>
            )}

            <div>
                <SectionHeader title="Historique" />
                <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Rechercher par nom ou téléphone..."
                        value={txSearchInput}
                        onChange={(e) => setTxSearchInput(e.target.value)}
                        className="pl-9"
                    />
                </div>
                {txLoading ? (
                    <div className="space-y-2">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-16 w-full rounded-2xl skeleton-shimmer" />
                        ))}
                    </div>
                ) : transactions.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
                        <HistoryIcon className="h-8 w-8 mx-auto mb-2 opacity-40" />
                        {txPagination.query ? "Aucune transaction ne correspond à cette recherche." : "Aucune transaction pour l'instant."}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-border divide-y divide-border overflow-hidden">
                        {transactions.map((t) => (
                            <TransactionRow
                                key={t.id}
                                icon={t.type === "IN" ? Receipt : Gift}
                                title={t.type === "IN" ? `Cotisation — ${t.memberName}` : `Cagnotte versée — ${t.memberName}`}
                                subtitle={t.groupName}
                                amount={t.amount}
                                date={t.date}
                                direction={t.type === "IN" ? "in" : "out"}
                                onClick={() => setSelectedTransaction(t)}
                            />
                        ))}
                    </div>
                )}
                <TablePagination page={txPagination.page} limit={PAGE_SIZE} total={txTotal} totalPages={txTotalPages} onPageChange={txPagination.setPage} />
            </div>

            <Sheet open={!!selectedTransaction} onOpenChange={(open) => !open && setSelectedTransaction(null)}>
                <SheetContent>
                    {selectedTransaction && (
                        <>
                            <SheetHeader>
                                <SheetTitle>{selectedTransaction.type === "IN" ? "Cotisation" : "Cagnotte versée"}</SheetTitle>
                            </SheetHeader>
                            <div className="px-4">
                                <div className="rounded-lg border border-border bg-card/50 divide-y divide-border">
                                    <WalletTxRow label="Membre" value={selectedTransaction.memberName} />
                                    <WalletTxRow label="Téléphone" value={selectedTransaction.memberPhone || "—"} />
                                    <WalletTxRow label="Tontine" value={selectedTransaction.groupName} />
                                    <WalletTxRow
                                        label="Montant"
                                        value={
                                            <span className={selectedTransaction.type === "IN" ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}>
                                                {selectedTransaction.type === "IN" ? "+" : "-"}
                                                {selectedTransaction.amount.toLocaleString("fr-FR")} F
                                            </span>
                                        }
                                    />
                                    <WalletTxRow label="Date" value={new Date(selectedTransaction.date).toLocaleString("fr-FR")} />
                                    {selectedTransaction.note && <WalletTxRow label="Note" value={selectedTransaction.note} />}
                                </div>
                            </div>
                        </>
                    )}
                </SheetContent>
            </Sheet>
        </div>
    );
}

function WalletTxRow({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
            <span className="text-muted-foreground shrink-0">{label}</span>
            <span className="font-semibold text-foreground text-right">{value}</span>
        </div>
    );
}
