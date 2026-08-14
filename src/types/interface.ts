/**
 * Interfaces PascalCase à la main, miroir des modèles Prisma du backend
 * `tontine/backend` (voir /Users/mobisoft/.claude/plans/cheeky-soaring-rossum.md,
 * section "Modèle de données"). DateTime → string (ISO), relations optionnelles
 * → `| null`, montants → number (Prisma Float).
 */

// ─── Enveloppe de réponse backend ────────────────────────────────
export interface BaseResponse<T> {
    statusCode: number;
    message: string;
    data: T;
}

// Enveloppe de PaginationService.paginate() côté backend — toutes les listes paginées
// (associations, membres, notifications...) renvoient cette forme dans `data`.
export interface Paginated<T> {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    data: T[];
}

// ─── Enums ────────────────────────────────────────────────────────
export type Role = 'SUPER_ADMIN' | 'USER';
export type AssociationRole = 'PRESIDENT' | 'GESTIONNAIRE' | 'MEMBRE';
export type MembershipStatus = 'ACTIVE' | 'SUSPENDED' | 'REMOVED';
export type GroupCycleType = 'WEEKLY' | 'BI_WEEKLY' | 'MONTHLY' | 'CUSTOM';
export type GroupStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type RoundStatus = 'OPEN' | 'PARTIALLY_PAID' | 'COMPLETED' | 'CLOSED';
export type FeeType = 'NONE' | 'FIXED' | 'PERCENTAGE';
export type CycleStatus = 'ACTIVE' | 'CLOSED';
export type BeneficiaryMode = 'MANUAL' | 'AUTOMATIC';

// ─── Modèles ──────────────────────────────────────────────────────

export interface User {
    id: string;
    email: string | null;
    indicatif: string;
    phone: string;
    fullName: string;
    role: Role;
    isActive: boolean;
    lastLatitude: number | null;
    lastLongitude: number | null;
    lastLocationAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface Association {
    id: string;
    name: string;
    description: string | null;
    logoUrl: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    ownerId: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
    /** Rôle de l'appelant dans cette association — null pour un SUPER_ADMIN (rôle global, pas de ligne AssociationMember). */
    myRole: AssociationRole | null;
}

export interface AssociationMember {
    id: string;
    userId: string;
    associationId: string;
    role: AssociationRole;
    status: MembershipStatus;
    invitedById: string | null;
    joinedAt: string;
}

// Le groupe est un conteneur permanent (nom, membres, gestionnaires) — la configuration de
// cotisation vit désormais sur ContributionCycle ("Ronde"), créé séparément.
export interface Group {
    id: string;
    associationId: string;
    name: string;
    description: string | null;
    status: GroupStatus;
    createdById: string;
    createdAt: string;
    updatedAt: string;
}

export interface MyGroup extends Group {
    association: { id: string; name: string };
    myPayoutOrder: number;
    joinedAt: string;
}

export interface ContributionCycle {
    id: string;
    groupId: string;
    cycleNumber: number;
    cycleType: GroupCycleType;
    frequencyDays: number | null;
    amountPerCycle: number;
    feeType: FeeType;
    feeValue: number;
    startDate: string;
    beneficiaryMode: BeneficiaryMode;
    status: CycleStatus;
    closedAt: string | null;
    createdById: string;
    createdAt: string;
    updatedAt: string;
}

// Champs calculés à la lecture côté backend (jamais stockés) — voir CyclesService.findOne.
export interface ContributionCycleDetail extends ContributionCycle {
    totalTours: number;
    remainingTours: number;
    estimatedEndDate: string;
    nextBeneficiary: GroupMemberWithUser | null;
}

export interface GroupManager {
    id: string;
    userId: string;
    groupId: string;
    assignedById: string;
    createdAt: string;
}

export interface GroupMember {
    id: string;
    userId: string;
    groupId: string;
    payoutOrder: number;
    status: MembershipStatus;
    joinedAt: string;
    createdAt: string;
    updatedAt: string;
}

export interface ContributionRound {
    id: string;
    groupId: string;
    cycleId: string;
    roundNumber: number;
    scheduledDate: string;
    amountPerCycle: number;
    feeType: FeeType;
    feeValue: number;
    status: RoundStatus;
    closedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface RoundContribution {
    id: string;
    roundId: string;
    groupMemberId: string;
    amountDue: number;
    feeDue: number;
    amountPaid: number;
    feePaid: number;
    status: RoundStatus;
    closedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface Payment {
    id: string;
    roundContributionId: string;
    amountCotisation: number;
    amountFee: number;
    totalAmount: number;
    recordedById: string;
    note: string | null;
    paidAt: string;
    createdAt: string;
}

export interface Payout {
    id: string;
    roundId: string;
    groupMemberId: string;
    amount: number;
    assignedById: string;
    paidOut: boolean;
    paidOutAt: string | null;
    note: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface Notification {
    id: string;
    userId: string;
    title: string;
    message: string;
    data: Record<string, unknown> | null;
    entityType: string | null;
    entityId: string | null;
    read: boolean;
    readAt: string | null;
    createdAt: string;
}

// ─── Fragments utilisateur & formes composées (include Prisma) ────
// Miroir des `select`/`include` réels des services backend — voir
// tontine/backend/src/{associations,groups,rounds,payments,payouts}/*.service.ts

export interface UserSummary {
    id: string;
    fullName: string;
    email?: string;
    phone: string | null;
}

export interface AssociationMemberWithUser extends AssociationMember {
    user: UserSummary;
}

export interface GroupManagerWithUser extends GroupManager {
    user: UserSummary;
}

export interface GroupMemberWithUser extends GroupMember {
    user: UserSummary;
}

// ─── Invitations ────────────────────────────────────────────────

export interface Invitation {
    id: string;
    token: string;
    associationId: string;
    groupId: string | null;
    createdById: string;
    expiresAt: string | null;
    maxUses: number | null;
    useCount: number;
    revoked: boolean;
    revokedAt: string | null;
    createdAt: string;
}

export interface InvitationWithRelations extends Invitation {
    group: { id: string; name: string } | null;
    createdBy: { id: string; fullName: string };
}

export interface ResolveInvitationResult {
    valid: boolean;
    reason?: 'REVOKED' | 'EXPIRED' | 'MAX_USES_REACHED' | 'NOT_FOUND';
    associationName: string | null;
    groupName: string | null;
}

export interface RoundContributionWithMember extends RoundContribution {
    groupMember: GroupMemberWithUser;
}

export interface ContributionRoundWithContributions extends ContributionRound {
    contributions: RoundContributionWithMember[];
    payout: Payout | null;
}

export interface RoundContributionDetail extends RoundContribution {
    payments: Payment[];
    groupMember: GroupMemberWithUser & { group: Group };
    round: ContributionRound;
}

export interface PaymentWithRecordedBy extends Payment {
    recordedBy: UserSummary;
}

export interface PayoutWithGroupMember extends Payout {
    round: ContributionRound;
    groupMember: GroupMemberWithUser;
}

// ─── Dashboard (payload branché par rôle, voir dashboard.service.ts) ──

export interface MonthlyPoint {
    date: string;
    amount: number;
}

export interface DistributionPoint {
    label: string;
    value: number;
}

export interface SuperAdminDashboard {
    role: 'SUPER_ADMIN';
    stats: {
        totalAssociations: number;
        totalGroups: number;
        totalMembers: number;
        activeGroups: number;
        totalCollected: number;
    };
    charts: {
        collectionsOverTime: MonthlyPoint[];
        associationsDistribution: DistributionPoint[];
        tontinesStatus: DistributionPoint[];
        membersByAssociation: DistributionPoint[];
    };
}

export interface ManagerDashboard {
    role: 'MANAGER';
    stats: {
        activeTontines: number;
        totalMembers: number;
        cotisationsAttendues: number;
        cotisationsRecues: number;
        cagnottesADistribuer: number;
    };
    groups: { id: string; name: string; memberCount: number; openRounds: number }[];
    charts: {
        collectionsOverTime: MonthlyPoint[];
        contributionsByTontine: { label: string; attendu: number; recu: number }[];
        membersByTontine: DistributionPoint[];
    };
}

export interface MemberDashboard {
    role: 'MEMBRE';
    openContributions: (RoundContribution & { round: ContributionRound & { group: { id: string; name: string } } })[];
    recentPayments: Payment[];
    upcomingRounds: { groupId: string; groupName: string; round: ContributionRound }[];
    receivedPayouts: Payout[];
    charts: {
        paymentsOverTime: MonthlyPoint[];
        contributionsByTontine: DistributionPoint[];
    };
}

export type DashboardSummary = SuperAdminDashboard | ManagerDashboard | MemberDashboard;

// ─── Administration plateforme (SUPER_ADMIN uniquement) ────────────

export interface AdminOrganization {
    id: string;
    name: string;
    isActive: boolean;
    createdAt: string;
    memberCount: number;
    groupCount: number;
    owner: { id: string; fullName: string; phone: string; isActive: boolean };
}

// ─── Wallets (vues calculées, lecture seule — voir WalletService) ──

export interface AssociationWallet {
    balance: number;
    entrees: number;
    sorties: number;
    cotisationsRecues: number;
    fraisRecus: number;
    cagnottesDistribuees: number;
}

export interface MemberWallet {
    balance: number;
    totalRecu: number;
    totalVerse: number;
    cotisationsPayees: number;
    fraisPayes: number;
}

export interface WalletTransaction {
    id: string;
    type: 'IN' | 'OUT';
    amount: number;
    date: string;
    groupName: string;
    memberName: string;
    memberPhone: string | null;
    note: string | null;
}
