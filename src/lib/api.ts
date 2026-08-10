import { getCookie } from '@/lib/cookies';
import {
    BaseResponse,
    Paginated,
    Association,
    AssociationMemberWithUser,
    AssociationRole,
    User,
    Group,
    GroupWithRounds,
    GroupCycleType,
    FeeType,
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
} from '@/types/interface';

export const getBaseUrl = (): string => {
    return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4010/api/v1';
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
    email: string;
    password: string;
    fullName: string;
    phone?: string;
}

export interface LoginPayload {
    email: string;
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

// =====================
// ASSOCIATIONS
// =====================

export interface CreateAssociationPayload {
    name: string;
    description?: string;
}

export const getAssociations = async (query?: string): Promise<BaseResponse<Paginated<Association>>> => {
    const qs = query ? `?query=${encodeURIComponent(query)}` : '';
    const response = await secureFetch(`${getBaseUrl()}/associations${qs}`, { method: 'GET' });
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

export const getAssociationMembers = async (associationId: string): Promise<BaseResponse<Paginated<AssociationMemberWithUser>>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/members`, { method: 'GET' });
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

// =====================
// GROUPS (TONTINES)
// =====================

export interface CreateGroupPayload {
    name: string;
    description?: string;
    cycleType: GroupCycleType;
    frequencyDays?: number;
    amountPerCycle: number;
    startDate: string;
    totalRounds?: number;
    endDate?: string;
    feeType?: FeeType;
    feeValue?: number;
}

export const getGroups = async (associationId: string, query?: string): Promise<BaseResponse<Paginated<Group>>> => {
    const qs = query ? `?query=${encodeURIComponent(query)}` : '';
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/groups${qs}`, { method: 'GET' });
    return await response.json();
};

export const createGroup = async (associationId: string, data: CreateGroupPayload): Promise<BaseResponse<Group>> => {
    const response = await secureFetch(`${getBaseUrl()}/associations/${associationId}/groups`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const getGroup = async (groupId: string): Promise<BaseResponse<GroupWithRounds>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}`, { method: 'GET' });
    return await response.json();
};

export const updateGroup = async (
    groupId: string,
    data: Partial<Pick<CreateGroupPayload, 'name' | 'description' | 'feeType' | 'feeValue'>>,
): Promise<BaseResponse<Group>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    return await response.json();
};

export const getGroupManagers = async (groupId: string): Promise<BaseResponse<GroupManagerWithUser[]>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/managers`, { method: 'GET' });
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

export const getGroupMembers = async (groupId: string): Promise<BaseResponse<GroupMemberWithUser[]>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/members`, { method: 'GET' });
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

export const getMyPayments = async (): Promise<BaseResponse<(Payment & { roundContribution: RoundContribution })[]>> => {
    const response = await secureFetch(`${getBaseUrl()}/payments/me`, { method: 'GET' });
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

export const getGroupPayouts = async (groupId: string): Promise<BaseResponse<PayoutWithGroupMember[]>> => {
    const response = await secureFetch(`${getBaseUrl()}/groups/${groupId}/payouts`, { method: 'GET' });
    return await response.json();
};

export const getMyPayouts = async (): Promise<BaseResponse<Payout[]>> => {
    const response = await secureFetch(`${getBaseUrl()}/payouts/me`, { method: 'GET' });
    return await response.json();
};

// =====================
// NOTIFICATIONS
// =====================

export const getNotifications = async (): Promise<BaseResponse<Paginated<Notification>>> => {
    const response = await secureFetch(`${getBaseUrl()}/notifications`, { method: 'GET' });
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
// DASHBOARD
// =====================

export const getDashboardSummary = async (): Promise<BaseResponse<DashboardSummary>> => {
    const response = await secureFetch(`${getBaseUrl()}/dashboard/summary`, { method: 'GET' });
    return await response.json();
};
