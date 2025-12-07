import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserData } from '@tourism/shared-types';

interface AuthState {
  user: UserData | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  setAuth: (user: UserData, accessToken: string, refreshToken: string) => void;
  logout: () => void;
  hasPermission: (module: string, action: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      setAuth: (user, accessToken, refreshToken) => {
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        set({ user, accessToken, refreshToken, isAuthenticated: true });
      },

      logout: () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
      },

      hasPermission: (module, action) => {
        const { user } = get();
        if (!user) return false;
        if (user.role === 'Admin') return true;
        return user.permissions.some(
          (p) => p.module === module && p.action === action
        );
      },
    }),
    {
      name: 'auth-storage',
    }
  )
);



