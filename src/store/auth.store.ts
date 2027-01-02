import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { setUnauthorizedHandler, TOKEN_KEY } from '../api/client';
import { getMyProfileApi } from '../api/profile.api';
import { User } from '../types/auth.types';

/** Cache no sensible del perfil para preservar la sesión de 7 días ante fallos temporales de red. */
const CACHED_USER_KEY = 'gymlab_cached_user_v1';

async function saveCachedUser(user: User): Promise<void> {
  await AsyncStorage.setItem(CACHED_USER_KEY, JSON.stringify(user)).catch(() => undefined);
}

async function readCachedUser(): Promise<User | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHED_USER_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && 'role_code' in parsed) {
      return parsed as User;
    }
  } catch {
    // Ignorar caché corrupta
  }
  return null;
}

async function clearCachedUser(): Promise<void> {
  await AsyncStorage.removeItem(CACHED_USER_KEY).catch(() => undefined);
}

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
      await saveCachedUser(fullUser);
      set({
        user: fullUser,
        token,
        isAuthenticated: true,
        isLoading: false,
      });
      return fullUser;
    } catch (error) {
      if (initialUser) {
        await saveCachedUser(initialUser);
        set({
          user: initialUser,
          token,
          isAuthenticated: true,
          isLoading: false,
        });
        return initialUser;
      }
      await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
      await clearCachedUser();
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
    await saveCachedUser(fullUser);
    set({ user: fullUser, isAuthenticated: true, isLoading: false });
    return fullUser;
  },

  updateUser: (patch: Partial<User>) => {
    set((state) => {
      const nextUser = state.user ? { ...state.user, ...patch } : state.user;
      if (nextUser) {
        void saveCachedUser(nextUser);
      }
      return { user: nextUser };
    });
  },

  logout: async () => {
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await clearCachedUser();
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
        await clearCachedUser();
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
        return;
      }

      try {
        const user = await getMyProfileApi();
        await saveCachedUser(user);
        set({
          user,
          token: storedToken,
          isAuthenticated: true,
          isLoading: false,
        });
      } catch (err) {
        const status = isAxiosError(err) ? err.response?.status : undefined;
        const isAuthRejected = status === 401 || status === 403;

        if (!isAuthRejected) {
          // Error temporal de red / servidor: preservar la sesión de 7 días si tenemos el usuario cacheado
          const cachedUser = await readCachedUser();
          if (cachedUser) {
            set({
              user: cachedUser,
              token: storedToken,
              isAuthenticated: true,
              isLoading: false,
            });
            return;
          }
        }

        await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
        await clearCachedUser();
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    } catch {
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
