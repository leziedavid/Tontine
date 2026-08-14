import { getCookie } from '@/lib/cookies';
import {
    BaseResponse,
    Paginated,
    Association,
    AssociationMemberWithUser,
    AssociationRole,
    User,
    Group,
    MyGroup,
    GroupCycleType,
    FeeType,
    BeneficiaryMode,
    ContributionCycle,
    ContributionCycleDetail,
    GroupManagerWithUser,
    GroupMemberWithUser,
    ContributionRoundWithContributions,
    RoundContributionDetail,
    RoundContribution,
    PaymentWithRecordedBy,
    Payment,
    Payout,
    PayoutWithGroupMember,
    Notification,
    DashboardSummary,
    Invitation,
    InvitationWithRelations,
    ResolveInvitationResult,
    AdminOrganization,
    AssociationWallet,
    MemberWallet,
    WalletTransaction,
} from '@/types/interface';

export const getBaseUrl = (): string => {
    return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4010/api/v1';
};

export interface PaginationParams {
    query?: string;
    page?: number;
    limit?: number;
}

// Construit une query string à partir des paramètres de pagination/recherche usuels —
// évite de répéter le même URLSearchParams boilerplate sur chaque endpoint paginé.
const buildQueryString = (params: PaginationParams): string => {
    const qs = new URLSearchParams();
    if (params.query) qs.set('query', params.query);
    if (params.page !== undefined) qs.set('page', String(params.page));
    if (params.limit !== undefined) qs.set('limit', String(params.limit));
    const s = qs.toString();
    return s ? `?${s}` : '';
};

// secureFetch: utilisé uniquement pour les routes protégées (JWT en cookie `token`)
export const secureFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
    const token = getCookie('token') || '';
    const headers: Record<string, string> = {
        ...(options.headers as Record<string, string> || {}),
        Authorization: `Bearer ${token}`,
    };

    // Ne force Content-Type: application/json que si pas déjà défini et pas FormData
    if (!headers['Content-Type'] && !(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, { ...options, headers });

    // Intercepte l'erreur 401 (session expirée / non autorisé)
    if (response.status === 401) {
        import('@/lib/auth').then((auth) => auth.logout());
    }

    return response;
};

// =====================
// AUTH
// =====================

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export interface RegisterPayload {
    indicatif: string;
    phone: string;
    password: string;
    fullName: string;
    email?: string;
}

export interface LoginPayload {
    phone: string;
    password: string;
}

export interface RefreshTokenPayload {
    refreshToken: string;
}

export const register = async (data: RegisterPayload): Promise<BaseResponse<AuthTokens>> => {
    const response = await fetch(`${getBaseUrl()}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const login = async (data: LoginPayload): Promise<BaseResponse<AuthTokens>> => {
    const response = await fetch(`${getBaseUrl()}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const refreshToken = async (data: RefreshTokenPayload): Promise<BaseResponse<AuthTokens>> => {
    const response = await fetch(`${getBaseUrl()}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const getMe = async (): Promise<BaseResponse<User>> => {
    const response = await secureFetch(`${getBaseUrl()}/auth/me`, {
        method: 'GET',
    });
    return await response.json();
};

export const updateMe = async (
    data: { fullName?: string; phone?: string; indicatif?: string; email?: string },
): Promise<BaseResponse<Omit<User, 'passwordHash'>>> => {
    const response = await secureFetch(`${getBaseUrl()}/auth/me`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const updateMyLocation = async (
    data: { latitude: number; longitude: number },
): Promise<BaseResponse<{ id: string; lastLatitude: number; lastLongitude: number; lastLocationAt: string }>> => {
    const response = await secureFetch(`${getBaseUrl()}/auth/me/location`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    return await response.json();
};

// =====================
// ASSOCIATIONS
// =====================

export interface CreateAssociationPayload {
    name: string;
    description?: string;
    logoUrl?: string;
    phone?: string;
    email?: string;
    address?: string;
}

export const getAssociations = async (params: PaginationParams = {}): Promise<BaseResponse<Paginated<Association>>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

export const getAssociation = async (id: string): Promise<BaseResponse<Association>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${id}`, { method: 'GET' });
    return await response.json();
};

export const createAssociation = async (data: CreateAssociationPayload): Promise<BaseResponse<Association>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const updateAssociation = async (id: string, data: CreateAssociationPayload): Promise<BaseResponse<Association>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const getAssociationMembers = async (
    associationId: string,
    params: PaginationParams = {},
): Promise<BaseResponse<Paginated<AssociationMemberWithUser>>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/members${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

export const addAssociationMember = async (
    associationId: string,
    data: { userId: string; role: AssociationRole },
): Promise<BaseResponse<AssociationMemberWithUser>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/members`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const updateAssociationMember = async (
    associationId: string,
    memberId: string,
    data: { role?: AssociationRole; status?: 'ACTIVE' | 'SUSPENDED' | 'REMOVED' },
): Promise<BaseResponse<AssociationMemberWithUser>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/members/${memberId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const removeAssociationMember = async (associationId: string, memberId: string): Promise<BaseResponse<AssociationMemberWithUser>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/members/${memberId}`, { method: 'DELETE' });
    return await response.json();
};

export interface CreateAssociationUserPayload {
    indicatif?: string;
    phone: string;
    fullName: string;
    email?: string;
}

// Création directe d'un compte GESTIONNAIRE (PRESIDENT uniquement) — mot de passe par défaut
// fixé côté backend ('@1234'), pas de sélecteur de rôle, réutilise la logique téléphone du
// formulaire Register.
export const createAssociationManager = async (
    associationId: string,
    data: CreateAssociationUserPayload,
): Promise<BaseResponse<AssociationMemberWithUser>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/managers`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};

// Création directe d'un compte MEMBRE (PRESIDENT ou GESTIONNAIRE), avec rattachement optionnel
// à un groupe existant (payoutOrder calculé automatiquement côté backend).
export const createAssociationMemberAccount = async (
    associationId: string,
    data: CreateAssociationUserPayload & { groupId?: string },
): Promise<BaseResponse<AssociationMemberWithUser>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/members/create`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export interface BulkCreateRowError {
    index: number;
    phone: string;
    message: string;
}

// Réponse de l'endpoint bulk : soit tout est créé (data), soit rien ne l'est et le détail des
// lignes invalides est renvoyé (errors) — le backend valide tout avant de créer quoi que ce
// soit, pour éviter les créations partielles.
export interface BulkCreateMembersResponse {
    statusCode: number;
    message: string;
    data?: AssociationMemberWithUser[];
    errors?: BulkCreateRowError[];
}

// Création en masse (saisie manuelle multiple ou import CSV/Excel) — même DTO que
// createAssociationMemberAccount, répété pour chaque ligne.
export const createAssociationMembersBulk = async (
    associationId: string,
    members: (CreateAssociationUserPayload & { groupId?: string })[],
): Promise<BulkCreateMembersResponse> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/members/bulk`, {
        method: 'POST',
        body: JSON.stringify({ members }),
    });
    return await response.json();
};

export interface MemberImportRowError {
    row: number;
    message: string;
}

// Réponse de l'import CSV/Excel : mêmes règles que le bulk JSON (tout ou rien), avec des
// erreurs indexées par numéro de ligne du fichier plutôt que par index de tableau.
export interface ImportMembersResponse {
    statusCode: number;
    message: string;
    data?: AssociationMemberWithUser[];
    errors?: MemberImportRowError[];
}

// Import CSV/Excel : le frontend envoie uniquement le fichier brut (+ groupe optionnel) en
// multipart — tout le parsing et la validation se font côté backend (voir
// AssociationsService.importMembersFromFile), rien n'est traité côté client.
export const importAssociationMembersFile = async (
    associationId: string,
    file: File,
    groupId?: string,
): Promise<ImportMembersResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    if (groupId) formData.append('groupId', groupId);
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/members/import`, {
        method: 'POST',
        body: formData,
    });
    return await response.json();
};

export const updateAssociationMemberProfile = async (
    associationId: string,
    memberId: string,
    data: { fullName?: string; phone?: string; indicatif?: string; email?: string },
): Promise<BaseResponse<{ id: string; fullName: string; phone: string; indicatif: string; email: string | null }>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/members/${memberId}/profile`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    return await response.json();
};

// =====================
// INVITATIONS
// =====================

export const createInvitation = async (
    associationId: string,
    data: { groupId?: string; expiresAt?: string; maxUses?: number },
): Promise<BaseResponse<Invitation>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/invitations`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const getInvitations = async (
    associationId: string,
    params: PaginationParams = {},
): Promise<BaseResponse<Paginated<InvitationWithRelations>>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/invitations${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

export const revokeInvitation = async (associationId: string, invitationId: string): Promise<BaseResponse<null>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/invitations/${invitationId}`, { method: 'DELETE' });
    return await response.json();
};

// Routes publiques — l'invité n'est pas encore authentifié, pas de secureFetch/Bearer.
export const resolveInvitation = async (token: string): Promise<BaseResponse<ResolveInvitationResult>> => {
    const response = await fetch(`${getBaseUrl()}/invitations/${token}`, { method: 'GET' });
    return await response.json();
};

export const redeemInvitation = async (
    token: string,
    data: { indicatif?: string; phone: string; password: string; fullName: string; email?: string },
): Promise<BaseResponse<AuthTokens>> => {
    const response = await fetch(`${getBaseUrl()}/invitations/${token}/redeem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return await response.json();
};

// =====================
// GROUPS (TONTINES)
// =====================

export interface CreateGroupPayload {
    name: string;
    description?: string;
}

export const getGroups = async (associationId: string, params: PaginationParams = {}): Promise<BaseResponse<Paginated<Group>>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/groups${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

export const getMyGroups = async (): Promise<BaseResponse<MyGroup[]>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/me`, { method: 'GET' });
    return await response.json();
};

export const createGroup = async (associationId: string, data: CreateGroupPayload): Promise<BaseResponse<Group>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/groups`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const getGroup = async (groupId: string): Promise<BaseResponse<Group>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}`, { method: 'GET' });
    return await response.json();
};

export const updateGroup = async (
    groupId: string,
    data: Partial<Pick<CreateGroupPayload, 'name' | 'description'>>,
): Promise<BaseResponse<Group>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const deleteGroup = async (groupId: string): Promise<BaseResponse<null>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}`, { method: 'DELETE' });
    return await response.json();
};

export const removeGroupMember = async (groupId: string, groupMemberId: string): Promise<BaseResponse<GroupMemberWithUser>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/members/${groupMemberId}`, { method: 'DELETE' });
    return await response.json();
};

// =====================
// RONDES (ContributionCycle)
// =====================

export interface CreateCyclePayload {
    cycleType: GroupCycleType;
    frequencyDays?: number;
    amountPerCycle: number;
    startDate: string;
    feeType?: FeeType;
    feeValue?: number;
    beneficiaryMode?: BeneficiaryMode;
}

export const createCycle = async (groupId: string, data: CreateCyclePayload): Promise<BaseResponse<ContributionCycle>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/cycles`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const getCycles = async (groupId: string): Promise<BaseResponse<ContributionCycle[]>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/cycles`, { method: 'GET' });
    return await response.json();
};

export const getCycle = async (cycleId: string): Promise<BaseResponse<ContributionCycleDetail>> => {
    const response = await secureFetch(`${getBaseUrl()}/cycles/${cycleId}`, { method: 'GET' });
    return await response.json();
};

export const closeCycle = async (cycleId: string): Promise<BaseResponse<ContributionCycle>> => {
    const response = await secureFetch(`${getBaseUrl()}/cycles/${cycleId}/close`, { method: 'PATCH' });
    return await response.json();
};

export const updateCycleFee = async (
    cycleId: string,
    data: { feeType: FeeType; feeValue: number },
): Promise<BaseResponse<ContributionCycle>> => {
    const response = await secureFetch(`${getBaseUrl()}/cycles/${cycleId}/fee`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const updateCycle = async (
    cycleId: string,
    data: { amountPerCycle?: number; feeType?: FeeType; feeValue?: number; beneficiaryMode?: BeneficiaryMode },
): Promise<BaseResponse<ContributionCycle>> => {
    const response = await secureFetch(`${getBaseUrl()}/cycles/${cycleId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const setCycleNextBeneficiary = async (
    cycleId: string,
    groupMemberId: string,
): Promise<BaseResponse<ContributionCycleDetail>> => {
    const response = await secureFetch(`${getBaseUrl()}/cycles/${cycleId}/next-beneficiary`, {
        method: 'PATCH',
        body: JSON.stringify({ groupMemberId }),
    });
    return await response.json();
};

export const getGroupManagers = async (
    groupId: string,
    params: PaginationParams = {},
): Promise<BaseResponse<Paginated<GroupManagerWithUser>>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/managers${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

export const assignGroupManager = async (groupId: string, userId: string): Promise<BaseResponse<GroupManagerWithUser>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/managers`, {
        method: 'POST',
        body: JSON.stringify({ userId }),
    });
    return await response.json();
};

export const revokeGroupManager = async (groupId: string, userId: string): Promise<BaseResponse<null>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/managers/${userId}`, { method: 'DELETE' });
    return await response.json();
};

export const getGroupMembers = async (
    groupId: string,
    params: PaginationParams = {},
): Promise<BaseResponse<Paginated<GroupMemberWithUser>>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/members${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

export const addGroupMember = async (groupId: string, data: { userId: string; payoutOrder: number }): Promise<BaseResponse<GroupMemberWithUser>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/members`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const updateGroupMember = async (
    groupId: string,
    groupMemberId: string,
    data: { payoutOrder?: number; status?: 'ACTIVE' | 'SUSPENDED' | 'REMOVED' },
): Promise<BaseResponse<GroupMemberWithUser>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/members/${groupMemberId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    return await response.json();
};

// =====================
// ROUNDS / GRILLE DE POINTAGE
// =====================

export const getGroupRounds = async (groupId: string): Promise<BaseResponse<ContributionRoundWithContributions[]>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/rounds`, { method: 'GET' });
    return await response.json();
};

export const getRound = async (groupId: string, roundId: string): Promise<BaseResponse<ContributionRoundWithContributions>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/rounds/${roundId}`, { method: 'GET' });
    return await response.json();
};

export const closeRound = async (groupId: string, roundId: string): Promise<BaseResponse<ContributionRoundWithContributions>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/rounds/${roundId}/close`, { method: 'PATCH' });
    return await response.json();
};

export const getMyContributions = async (): Promise<BaseResponse<RoundContributionDetail[]>> => {
    const response = await secureFetch(`${getBaseUrl()}/round-contributions/me`, { method: 'GET' });
    return await response.json();
};

export const getContribution = async (roundContributionId: string): Promise<BaseResponse<RoundContributionDetail>> => {
    const response = await secureFetch(`${getBaseUrl()}/round-contributions/${roundContributionId}`, { method: 'GET' });
    return await response.json();
};

// =====================
// PAYMENTS
// =====================

export interface RecordPaymentResult {
    payment: Payment;
    roundContributionId: string;
    groupId: string;
    remainingCotisation: number;
    remainingFee: number;
}

export const recordPayment = async (
    roundContributionId: string,
    data: { amount: number; note?: string },
): Promise<BaseResponse<RecordPaymentResult> & { statusCode: number }> => {
    const response = await secureFetch(`${getBaseUrl()}/round-contributions/${roundContributionId}/payments`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const getContributionPayments = async (roundContributionId: string): Promise<BaseResponse<PaymentWithRecordedBy[]>> => {
    const response = await secureFetch(`${getBaseUrl()}/round-contributions/${roundContributionId}/payments`, { method: 'GET' });
    return await response.json();
};

export const getMyPayments = async (
    params: PaginationParams = {},
): Promise<BaseResponse<Paginated<Payment & { roundContribution: RoundContribution }>>> => {
    const response = await secureFetch(`${getBaseUrl()}/payments/me${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

export const getPayment = async (paymentId: string): Promise<BaseResponse<PaymentWithRecordedBy>> => {
    const response = await secureFetch(`${getBaseUrl()}/payments/${paymentId}`, { method: 'GET' });
    return await response.json();
};

// =====================
// PAYOUTS
// =====================

export const assignPayout = async (groupId: string, roundId: string): Promise<BaseResponse<Payout>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/rounds/${roundId}/payout`, { method: 'POST' });
    return await response.json();
};

export const disbursePayout = async (payoutId: string): Promise<BaseResponse<Payout>> => {
    const response = await secureFetch(`${getBaseUrl()}/payouts/${payoutId}/disburse`, { method: 'PATCH' });
    return await response.json();
};

export const getGroupPayouts = async (
    groupId: string,
    params: PaginationParams = {},
): Promise<BaseResponse<Paginated<PayoutWithGroupMember>>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/payouts${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

export const getMyPayouts = async (params: PaginationParams = {}): Promise<BaseResponse<Paginated<Payout>>> => {
    const response = await secureFetch(`${getBaseUrl()}/payouts/me${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

// =====================
// NOTIFICATIONS
// =====================

export const getNotifications = async (params: PaginationParams = {}): Promise<BaseResponse<Paginated<Notification>>> => {
    const response = await secureFetch(`${getBaseUrl()}/notifications${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

export const markNotificationRead = async (id: string): Promise<BaseResponse<Notification>> => {
    const response = await secureFetch(`${getBaseUrl()}/notifications/${id}/read`, { method: 'PATCH' });
    return await response.json();
};

export const markAllNotificationsRead = async (): Promise<BaseResponse<null>> => {
    const response = await secureFetch(`${getBaseUrl()}/notifications/read-all`, { method: 'PATCH' });
    return await response.json();
};

// =====================
// PUSH
// =====================

export interface PushSubscriptionRecord {
    id: string;
    userId: string;
    token: string;
    device: string | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export const subscribePush = async (data: { token: string; device?: string }): Promise<BaseResponse<PushSubscriptionRecord>> => {
    const response = await secureFetch(`${getBaseUrl()}/push/subscribe`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const getMyPushSubscriptions = async (): Promise<BaseResponse<PushSubscriptionRecord[]>> => {
    const response = await secureFetch(`${getBaseUrl()}/push/subscriptions`, { method: 'GET' });
    return await response.json();
};

export const togglePushSubscription = async (token: string, isActive: boolean): Promise<BaseResponse<PushSubscriptionRecord>> => {
    const response = await secureFetch(`${getBaseUrl()}/push/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ token, isActive }),
    });
    return await response.json();
};

export const unsubscribePush = async (token: string): Promise<BaseResponse<null>> => {
    const response = await secureFetch(`${getBaseUrl()}/push/unsubscribe`, {
        method: 'DELETE',
        body: JSON.stringify({ token }),
    });
    return await response.json();
};

// =====================
// DASHBOARD
// =====================

export const getDashboardSummary = async (): Promise<BaseResponse<DashboardSummary>> => {
    const response = await secureFetch(`${getBaseUrl()}/dashboard/summary`, { method: 'GET' });
    return await response.json();
};

// =====================
// ADMIN (SUPER_ADMIN uniquement)
// =====================

export const getAdminOrganizations = async (params: PaginationParams = {}): Promise<BaseResponse<Paginated<AdminOrganization>>> => {
    const response = await secureFetch(`${getBaseUrl()}/admin/organizations${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

export const suspendOrganization = async (id: string): Promise<BaseResponse<Association>> => {
    const response = await secureFetch(`${getBaseUrl()}/admin/organizations/${id}/suspend`, { method: 'PATCH' });
    return await response.json();
};

export const reactivateOrganization = async (id: string): Promise<BaseResponse<Association>> => {
    const response = await secureFetch(`${getBaseUrl()}/admin/organizations/${id}/reactivate`, { method: 'PATCH' });
    return await response.json();
};

export const suspendUser = async (id: string): Promise<BaseResponse<User>> => {
    const response = await secureFetch(`${getBaseUrl()}/admin/users/${id}/suspend`, { method: 'PATCH' });
    return await response.json();
};

export const reactivateUser = async (id: string): Promise<BaseResponse<User>> => {
    const response = await secureFetch(`${getBaseUrl()}/admin/users/${id}/reactivate`, { method: 'PATCH' });
    return await response.json();
};

// =====================
// WALLET (vues calculées, lecture seule)
// =====================

export const getAssociationWallet = async (associationId: string): Promise<BaseResponse<AssociationWallet>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/wallet`, { method: 'GET' });
    return await response.json();
};

export const getAssociationWalletTransactions = async (
    associationId: string,
    params: PaginationParams = {},
): Promise<BaseResponse<Paginated<WalletTransaction>>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/wallet/transactions${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};

export const getMyWallet = async (): Promise<BaseResponse<MemberWallet>> => {
    const response = await secureFetch(`${getBaseUrl()}/users/me/wallet`, { method: 'GET' });
    return await response.json();
};

export const getMyWalletTransactions = async (params: PaginationParams = {}): Promise<BaseResponse<Paginated<WalletTransaction>>> => {
    const response = await secureFetch(`${getBaseUrl()}/users/me/wallet/transactions${buildQueryString(params)}`, { method: 'GET' });
    return await response.json();
};
