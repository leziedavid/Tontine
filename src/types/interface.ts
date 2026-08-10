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

// ─── Modèles ──────────────────────────────────────────────────────

export interface User {
    id: string;
    email: string;
    phone: string | null;
    fullName: string;
    role: Role;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface Association {
    id: string;
    name: string;
    description: string | null;
    logoUrl: string | null;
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

export interface Group {
    id: string;
    associationId: string;
    name: string;
    description: string | null;
    cycleType: GroupCycleType;
    frequencyDays: number | null;
    amountPerCycle: number;
    startDate: string;
    totalRounds: number;
    feeType: FeeType;
    feeValue: number;
    status: GroupStatus;
    createdById: string;
    createdAt: string;
    updatedAt: string;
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

export interface GroupWithRounds extends Group {
    rounds: ContributionRound[];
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

export interface SuperAdminDashboard {
    role: 'SUPER_ADMIN';
    stats: {
        totalAssociations: number;
        totalGroups: number;
        totalMembers: number;
        activeGroups: number;
        totalCollected: number;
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
}

export interface MemberDashboard {
    role: 'MEMBRE';
    openContributions: (RoundContribution & { round: ContributionRound & { group: { id: string; name: string } } })[];
    recentPayments: Payment[];
    upcomingRounds: { groupId: string; groupName: string; round: ContributionRound }[];
    receivedPayouts: Payout[];
}

export type DashboardSummary = SuperAdminDashboard | ManagerDashboard | MemberDashboard;
