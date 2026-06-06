import { Session, User } from '@supabase/supabase-js';
import { create } from 'zustand';

import { hasSupabaseConfig, supabase } from '@/lib/supabase';
import { clearRuntimeLockState, loadAppLockForUser } from '@/store/appLockStore';
import { clearBudgetStore, loadBudgetStoreForUser } from '@/store/budgetStore';
import { clearFinanceStoreRuntime, loadFinanceStoreForUser } from '@/store/financeStore';
import { clearGoalStoreRuntime, loadGoalStoreForUser } from '@/store/goalStore';
import { clearHabitStoreRuntime, loadHabitStoreForUser } from '@/store/habitStore';
import { clearJournalStoreRuntime, loadJournalStoreForUser } from '@/store/journalStore';
import { clearTaskStoreRuntime, loadTaskStoreForUser } from '@/store/taskStore';
import { fetchProfile, updateProfile as updateProfileRow } from '@/services/profileService';
import { AuthActionResult, AuthCredentials } from '@/types/auth';
import { UpdateProfileInput, UserProfile, UserRole } from '@/types/profile';
import { migrateV1LocalDataToUser } from '@/utils/v1Migration';

type AuthStore = {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  role: UserRole | null;
  isAuthLoading: boolean;
  isProfileLoading: boolean;
  isSessionRestored: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  initializeAuth: () => Promise<void>;
  refreshProfile: () => Promise<AuthActionResult>;
  updateProfile: (input: UpdateProfileInput) => Promise<AuthActionResult>;
  signIn: (credentials: AuthCredentials) => Promise<AuthActionResult>;
  signUp: (credentials: AuthCredentials) => Promise<AuthActionResult>;
  signOut: () => Promise<AuthActionResult>;
  clearError: () => void;
};

let authSubscription: { unsubscribe: () => void } | null = null;

function getMissingConfigMessage() {
  return 'Supabase belum dikonfigurasi. Isi EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.';
}

function getInactiveAccountMessage() {
  return 'Akun kamu dinonaktifkan. Hubungi admin LifeNeast.';
}

function getAuthErrorMessage(error: unknown) {
  const message =
    error && typeof error === 'object' && 'message' in error
      ? String(error.message)
      : null;

  if (message?.toLowerCase().includes('email rate limit exceeded')) {
    return 'Terlalu banyak percobaan email. Tunggu beberapa saat atau coba lagi nanti.';
  }

  if (message) {
    return message;
  }

  return 'Terjadi kesalahan auth. Coba lagi sebentar.';
}

async function loadProfile(user: User) {
  const { data, error } = await fetchProfile(user.id);

  if (error) {
    throw error;
  }

  return data;
}

async function loadFeatureStoresForUser(userId: string) {
  await migrateV1LocalDataToUser(userId);
  await Promise.all([
    loadAppLockForUser(userId),
    loadTaskStoreForUser(userId),
    loadFinanceStoreForUser(userId),
    loadHabitStoreForUser(userId),
    loadJournalStoreForUser(userId),
    loadGoalStoreForUser(userId),
    loadBudgetStoreForUser(userId),
  ]);
}

function clearFeatureStoresRuntime() {
  clearRuntimeLockState();
  clearTaskStoreRuntime();
  clearFinanceStoreRuntime();
  clearHabitStoreRuntime();
  clearJournalStoreRuntime();
  clearGoalStoreRuntime();
  clearBudgetStore();
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  role: null,
  isAuthLoading: false,
  isProfileLoading: false,
  isSessionRestored: false,
  isAdmin: false,
  isLoading: false,
  isInitialized: false,
  error: null,
  initializeAuth: async () => {
    if (get().isInitialized) {
      return;
    }

    set({
      isAuthLoading: true,
      isProfileLoading: false,
      isSessionRestored: false,
      isLoading: true,
      error: null,
    });

    if (!hasSupabaseConfig) {
      set({
        isLoading: false,
        isAuthLoading: false,
        isProfileLoading: false,
        isSessionRestored: true,
        isInitialized: true,
        error: null,
      });
      return;
    }

    try {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        throw error;
      }

      const session = data.session;
      const user = session?.user ?? null;
      set({ isSessionRestored: true, isProfileLoading: Boolean(user) });
      const profile = user ? await loadProfile(user) : null;

      if (profile && !profile.is_active) {
        await supabase.auth.signOut();
        clearFeatureStoresRuntime();
        set({
          session: null,
          user: null,
          profile: null,
          role: null,
          isAuthLoading: false,
          isProfileLoading: false,
          isSessionRestored: true,
          isAdmin: false,
          isInitialized: true,
          isLoading: false,
          error: getInactiveAccountMessage(),
        });
        return;
      }

      if (user) {
        await loadFeatureStoresForUser(user.id);
      } else {
        clearFeatureStoresRuntime();
      }

      set({
        session,
        user,
        profile,
        role: profile?.role ?? null,
        isAuthLoading: false,
        isProfileLoading: false,
        isSessionRestored: true,
        isAdmin: profile?.role === 'admin',
        isInitialized: true,
        isLoading: false,
      });

      if (!authSubscription) {
        const { data: subscriptionData } = supabase.auth.onAuthStateChange(
          (_event, nextSession) => {
            const nextUser = nextSession?.user ?? null;

            if (!nextUser) {
              clearFeatureStoresRuntime();
              set({
                session: null,
                user: null,
                profile: null,
                role: null,
                isAuthLoading: false,
                isProfileLoading: false,
                isSessionRestored: true,
                isAdmin: false,
                isInitialized: true,
                isLoading: false,
              });
              return;
            }

            set({
              session: nextSession,
              user: nextUser,
              profile: null,
              role: null,
              isAuthLoading: false,
              isProfileLoading: true,
              isSessionRestored: true,
              isAdmin: false,
              isLoading: true,
              error: null,
            });

            void loadProfile(nextUser)
              .then(async (nextProfile) => {
                if (!nextProfile.is_active) {
                  await supabase.auth.signOut();
                  clearFeatureStoresRuntime();
                  set({
                    session: null,
                    user: null,
                    profile: null,
                    role: null,
                    isAuthLoading: false,
                    isProfileLoading: false,
                    isSessionRestored: true,
                    isAdmin: false,
                    isInitialized: true,
                    isLoading: false,
                    error: getInactiveAccountMessage(),
                  });
                  return;
                }

                await loadFeatureStoresForUser(nextUser.id);

                set({
                  session: nextSession,
                  user: nextUser,
                  profile: nextProfile,
                  role: nextProfile.role,
                  isAuthLoading: false,
                  isProfileLoading: false,
                  isSessionRestored: true,
                  isAdmin: nextProfile.role === 'admin',
                  isInitialized: true,
                  isLoading: false,
                  error: null,
                });
              })
              .catch((profileError) => {
                set({
                  session: nextSession,
                  user: nextUser,
                  profile: null,
                  role: null,
                  isAuthLoading: false,
                  isProfileLoading: false,
                  isSessionRestored: true,
                  isAdmin: false,
                  isInitialized: true,
                  isLoading: false,
                  error: getAuthErrorMessage(profileError),
                });
              });
          }
        );

        authSubscription = subscriptionData.subscription;
      }
    } catch (error) {
      set({
        isInitialized: true,
        isLoading: false,
        isAuthLoading: false,
        isProfileLoading: false,
        isSessionRestored: true,
        error: getAuthErrorMessage(error),
      });
    }
  },
  refreshProfile: async () => {
    const user = get().user;

    if (!user) {
      return { success: false, message: 'Session tidak aktif.' };
    }

    set({ isLoading: true, isProfileLoading: true, error: null });

    try {
      const profile = await loadProfile(user);

      if (!profile.is_active) {
        await get().signOut();
        const message = getInactiveAccountMessage();
        set({ error: message });
        return { success: false, message };
      }

      await loadFeatureStoresForUser(user.id);

      set({
        profile,
        role: profile.role,
        isProfileLoading: false,
        isAdmin: profile.role === 'admin',
        isLoading: false,
        error: null,
      });

      return { success: true };
    } catch (error) {
      const message = getAuthErrorMessage(error);
      set({ isLoading: false, error: message });
      set({ isProfileLoading: false });
      return { success: false, message };
    }
  },
  updateProfile: async (input) => {
    const user = get().user;

    if (!user) {
      return { success: false, message: 'Session tidak aktif.' };
    }

    set({ isLoading: true, error: null });

    const { data, error } = await updateProfileRow(user.id, input);

    if (error) {
      const message = getAuthErrorMessage(error);
      set({ isLoading: false, error: message });
      return { success: false, message };
    }

    set({
      profile: data,
      role: data.role,
      isAdmin: data.role === 'admin',
      isLoading: false,
      error: null,
    });

    return { success: true };
  },
  signIn: async ({ email, password }) => {
    if (!hasSupabaseConfig) {
      const message = getMissingConfigMessage();
      set({ error: message });
      return { success: false, message };
    }

    set({ isLoading: true, isAuthLoading: true, isProfileLoading: false, error: null });

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      const message = getAuthErrorMessage(error);
      set({ isLoading: false, isAuthLoading: false, error: message });
      return { success: false, message };
    }

    try {
      const profile = await loadProfile(data.user);

      if (!profile.is_active) {
        await supabase.auth.signOut();
        clearFeatureStoresRuntime();
        const message = getInactiveAccountMessage();
        set({
          session: null,
          user: null,
          profile: null,
          role: null,
          isAuthLoading: false,
          isProfileLoading: false,
          isSessionRestored: true,
          isAdmin: false,
          isLoading: false,
          isInitialized: true,
          error: message,
        });
        return { success: false, message };
      }

      await loadFeatureStoresForUser(data.user.id);

      set({
        session: data.session,
        user: data.user,
        profile,
        role: profile.role,
        isAuthLoading: false,
        isProfileLoading: false,
        isSessionRestored: true,
        isAdmin: profile.role === 'admin',
        isLoading: false,
        isInitialized: true,
      });

      return { success: true };
    } catch (profileError) {
      const message = getAuthErrorMessage(profileError);
      set({ isLoading: false, isAuthLoading: false, isProfileLoading: false, error: message });
      return { success: false, message };
    }
  },
  signUp: async ({ email, password }) => {
    if (!hasSupabaseConfig) {
      const message = getMissingConfigMessage();
      set({ error: message });
      return { success: false, message };
    }

    set({ isLoading: true, isAuthLoading: true, isProfileLoading: false, error: null });

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (error) {
      const message = getAuthErrorMessage(error);
      set({ isLoading: false, isAuthLoading: false, error: message });
      return { success: false, message };
    }

    const message = data.session
      ? undefined
      : 'Cek email untuk verifikasi akun sebelum login.';
    const profile = data.user && data.session ? await loadProfile(data.user) : null;

    if (data.user && data.session) {
      await loadFeatureStoresForUser(data.user.id);
    } else {
      clearFeatureStoresRuntime();
    }

    set({
      session: data.session,
      user: data.user,
      profile,
      role: profile?.role ?? null,
      isAuthLoading: false,
      isProfileLoading: false,
      isSessionRestored: true,
      isAdmin: profile?.role === 'admin',
      isLoading: false,
      isInitialized: true,
      error: null,
    });

    return { success: true, message };
  },
  signOut: async () => {
    set({ isLoading: true, isAuthLoading: true, error: null });

    const { error } = hasSupabaseConfig
      ? await supabase.auth.signOut()
      : { error: null };

    if (error) {
      const message = getAuthErrorMessage(error);
      set({ isLoading: false, isAuthLoading: false, error: message });
      return { success: false, message };
    }

    set({
      session: null,
      user: null,
      profile: null,
      role: null,
      isAuthLoading: false,
      isProfileLoading: false,
      isSessionRestored: true,
      isAdmin: false,
      isLoading: false,
      isInitialized: true,
      error: null,
    });
    clearFeatureStoresRuntime();

    return { success: true };
  },
  clearError: () => set({ error: null }),
}));
