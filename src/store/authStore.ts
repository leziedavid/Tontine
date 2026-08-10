"use client";

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getMe, getAssociations } from '@/lib/api';
import { User, AssociationRole } from '@/types/interface';

interface AuthState {
    user: User | null;
    associationRoles: Record<string, AssociationRole>;
    hydrated: boolean;
    hydrating: boolean;
    hydrate: () => Promise<void>;
    clear: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            user: null,
            associationRoles: {},
            hydrated: false,
            hydrating: false,

            // Récupère l'utilisateur courant (/auth/me) et ses associations, appelé au
            // montage du layout dashboard. Idempotent tant que `hydrated` est déjà true —
            // le layout ne rappelle pas hydrate() une fois hydraté.
            hydrate: async () => {
                if (get().hydrating) return;

                set({ hydrating: true });
                try {
                    const [meRes, assocRes] = await Promise.all([getMe(), getAssociations()]);

                    const associationRoles: Record<string, AssociationRole> = {};
                    for (const a of assocRes?.data?.data ?? []) {
                        if (a.myRole) associationRoles[a.id] = a.myRole;
                    }

                    set({
                        user: meRes?.statusCode === 200 ? (meRes.data ?? null) : null,
                        associationRoles,
                        hydrated: true,
                    });
                } catch (error) {
                    console.error('Erreur hydratation auth:', error);
                    set({ hydrated: true });
                } finally {
                    set({ hydrating: false });
                }
            },

            clear: () => set({ user: null, associationRoles: {}, hydrated: false }),
        }),
        {
            name: 'tontine-auth-store',
            // Ne jamais persister `hydrated`/`hydrating` : un échec (401, coupure réseau)
            // ne doit jamais se figer en localStorage comme un état "réussi" qui bloquerait
            // tout nouvel essai après un simple rechargement de page.
            partialize: (state) => ({
                user: state.user,
                associationRoles: state.associationRoles,
            }),
        },
    ),
);

if (typeof window !== 'undefined') {
    window.addEventListener('auth-logout', () => useAuthStore.getState().clear());
}
