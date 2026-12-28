import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { setUnauthorizedHandler, TOKEN_KEY } from '../api/client';
import { getMyProfileApi } from '../api/profile.api';
import { User } from '../types/auth.types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, initialUser?: User) => Promise<User>;
  refreshProfile: () => Promise<User>;
  updateUser: (patch: Partial<User>) => void;
  logout: () => Promise<void>;
  hydrateSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (token: string, initialUser?: User) => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);

    try {
      const fullUser = await getMyProfileApi();
      set({
        user: fullUser,
        token,
        isAuthenticated: true,
        isLoading: false,
      });
      return fullUser;
    } catch (error) {
      if (initialUser) {
        set({
          user: initialUser,
          token,
          isAuthenticated: true,
          isLoading: false,
        });
        return initialUser;
      }
      await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
      throw error;
    }
  },

  refreshProfile: async () => {
    const fullUser = await getMyProfileApi();
    set({ user: fullUser, isAuthenticated: true, isLoading: false });
    return fullUser;
  },

  updateUser: (patch: Partial<User>) => {
    set((state) => ({
      user: state.user ? { ...state.user, ...patch } : state.user,
    }));
  },

  logout: async () => {
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    } catch {
      // Ignorar errores al limpiar almacenamiento seguro.
    } finally {
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  hydrateSession: async () => {
    set({ isLoading: true });
    try {
      const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!storedToken) {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
        return;
      }

      const user = await getMyProfileApi();
      set({
        user,
        token: storedToken,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch {
      await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },
}));

setUnauthorizedHandler(() => {
  const { isAuthenticated, logout } = useAuthStore.getState();
  if (isAuthenticated) {
    void logout();
  }
});
