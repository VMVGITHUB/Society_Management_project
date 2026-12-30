import { create } from 'zustand';
import { User } from '../types';
import { api, setToken, loadToken } from '../api/client';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  societyId: number;

  init: () => Promise<void>;
  login: (token: string, user: User) => void;
  logout: () => void;
  refreshMe: () => Promise<void>;
  setSocietyId: (id: number) => void;
}

function extractSocietyId(user: User): number {
  return user.societies?.[0]?.id
    ?? user.flat?.society_id
    ?? (user as any).guard_info?.society_id
    ?? 1;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user:            null,
  token:           null,
  isLoading:       true,
  isAuthenticated: false,
  societyId:       1,

  init: async () => {
    const t = await loadToken();
    if (t) {
      try {
        const r = await api.get<User>('/auth/me');
        set({
          user: r.data,
          token: t,
          isAuthenticated: true,
          isLoading: false,
          societyId: extractSocietyId(r.data),
        });
      } catch {
        setToken(null);
        set({ isLoading: false });
      }
    } else {
      set({ isLoading: false });
    }
  },

  login: (token, user) => {
    setToken(token);
    set({ token, user, isAuthenticated: true, societyId: extractSocietyId(user) });
  },

  logout: () => {
    setToken(null);
    set({ token: null, user: null, isAuthenticated: false, societyId: 1 });
  },

  refreshMe: async () => {
    try {
      const r = await api.get<User>('/auth/me');
      set({ user: r.data });
    } catch {}
  },

  setSocietyId: (id) => set({ societyId: id }),
}));
