import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type {
  AuthUser,
  ChangeEmailInput,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from './auth.types';
import {
  authorizedRequest,
  changePasswordSession,
  logoutSession,
  loginSession,
  registerSession,
  restoreSession,
  setSessionExpiredHandler,
} from './session';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (input: UpdateProfileInput) => Promise<AuthUser>;
  changePassword: (input: ChangePasswordInput) => Promise<void>;
  changeEmail: (input: ChangeEmailInput) => Promise<AuthUser>;
  deleteAccount: (password?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let active = true;

    setSessionExpiredHandler(() => {
      if (active) {
        queryClient.clear();
        setUser(null);
        setStatus('anonymous');
      }
    });

    restoreSession()
      .then((session) => {
        if (!active) {
          return;
        }

        setUser(session?.user ?? null);
        setStatus(session ? 'authenticated' : 'anonymous');
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setStatus('anonymous');
        }
      });

    return () => {
      active = false;
      setSessionExpiredHandler(null);
    };
  }, [queryClient]);

  const login = useCallback(
    async (input: LoginInput) => {
      const session = await loginSession(input);
      queryClient.clear();
      setUser(session.user);
      setStatus('authenticated');
    },
    [queryClient],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const session = await registerSession(input);
      queryClient.clear();
      setUser(session.user);
      setStatus('authenticated');
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    await logoutSession();
    queryClient.clear();
    setUser(null);
    setStatus('anonymous');
  }, [queryClient]);

  const updateProfile = useCallback(async (input: UpdateProfileInput) => {
    const updated = await authorizedRequest<AuthUser>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });

    setUser(updated);
    return updated;
  }, []);

  const changePassword = useCallback(async (input: ChangePasswordInput) => {
    await changePasswordSession(input);
  }, []);

  const changeEmail = useCallback(async (input: ChangeEmailInput) => {
    const updated = await authorizedRequest<AuthUser>('/users/me/email', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });

    setUser(updated);
    return updated;
  }, []);

  const deleteAccount = useCallback(
    async (password?: string) => {
      await authorizedRequest<void>('/users/me', {
        method: 'DELETE',
        body: JSON.stringify(password ? { password } : {}),
      });
      await logoutSession();
      queryClient.clear();
      setUser(null);
      setStatus('anonymous');
    },
    [queryClient],
  );

  const value = useMemo(
    () => ({
      status,
      user,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      changeEmail,
      deleteAccount,
    }),
    [
      status,
      user,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      changeEmail,
      deleteAccount,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
