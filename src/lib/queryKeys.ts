/**
 * Query Key Factory — source unique de vérité pour les clés React Query.
 * Permet une invalidation précise du cache et évite les fautes de frappe.
 *
 * Usage :
 *   useQuery({ queryKey: queryKeys.associations.list({ page: 1 }), ... })
 *   queryClient.invalidateQueries({ queryKey: queryKeys.associations.all })
 */

export const queryKeys = {
  // ─── Auth ──────────────────────────────────────────────────────
  auth: {
    me: ['auth', 'me'] as const,
  },

  // ─── Dashboard ─────────────────────────────────────────────────
  dashboard: {
    summary: ['dashboard', 'summary'] as const,
  },

  // ─── Associations ──────────────────────────────────────────────
  associations: {
    all: ['associations'] as const,
    list: (params?: Record<string, unknown>) => ['associations', 'list', params] as const,
    detail: (id: string) => ['associations', 'detail', id] as const,
  },

  // ─── Groups ────────────────────────────────────────────────────
  groups: {
    all: ['groups'] as const,
    list: (params?: Record<string, unknown>) => ['groups', 'list', params] as const,
    detail: (id: string) => ['groups', 'detail', id] as const,
    mine: ['groups', 'mine'] as const,
  },

  // ─── Rounds (grille de pointage) ───────────────────────────────
  rounds: {
    all: ['rounds'] as const,
    list: (params?: Record<string, unknown>) => ['rounds', 'list', params] as const,
    detail: (id: string) => ['rounds', 'detail', id] as const,
  },

  // ─── Round Contributions (cellules de la grille) ───────────────
  roundContributions: {
    all: ['roundContributions'] as const,
    list: (params?: Record<string, unknown>) => ['roundContributions', 'list', params] as const,
    detail: (id: string) => ['roundContributions', 'detail', id] as const,
  },

  // ─── Payments ──────────────────────────────────────────────────
  payments: {
    all: ['payments'] as const,
    list: (params?: Record<string, unknown>) => ['payments', 'list', params] as const,
    detail: (id: string) => ['payments', 'detail', id] as const,
  },

  // ─── Payouts ───────────────────────────────────────────────────
  payouts: {
    all: ['payouts'] as const,
    list: (params?: Record<string, unknown>) => ['payouts', 'list', params] as const,
    detail: (id: string) => ['payouts', 'detail', id] as const,
  },

  // ─── Notifications ─────────────────────────────────────────────
  notifications: {
    all: ['notifications'] as const,
    list: (params?: Record<string, unknown>) => ['notifications', 'list', params] as const,
    detail: (id: string) => ['notifications', 'detail', id] as const,
  },

  // ─── Wallet (vues calculées) ───────────────────────────────────
  wallet: {
    mine: ['wallet', 'mine'] as const,
    mineTransactions: ['wallet', 'mine', 'transactions'] as const,
    association: (associationId: string) => ['wallet', 'association', associationId] as const,
    associationTransactions: (associationId: string) => ['wallet', 'association', associationId, 'transactions'] as const,
  },
} as const;
