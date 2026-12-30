import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { adminApi, type AdminStatusResponse } from './adminApi';

interface AdminAuthContextValue {
  loading: boolean;
  needsBootstrap: boolean;
  authenticated: boolean;
  statusError: string | null;
  expiresAt: string | null;
  passwordUpdatedAt: string | null;
  lastLoginAt: string | null;
  refreshStatus: () => Promise<AdminStatusResponse | null>;
  login: (password: string) => Promise<void>;
  bootstrap: (bootstrapSecret: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [status, setStatus] = useState<AdminStatusResponse>({
    needsBootstrap: false,
    authenticated: false,
    csrfToken: null,
    expiresAt: null,
    passwordUpdatedAt: null,
    lastLoginAt: null,
  });

  const refreshStatus = useCallback(async (): Promise<AdminStatusResponse | null> => {
    setLoading(true);
    setStatusError(null);
    try {
      const data = await adminApi.request<AdminStatusResponse>('/status');
      adminApi.setCsrfToken(data.csrfToken);
      setStatus(data);
      return data;
    } catch (err) {
      adminApi.setCsrfToken(null);
      setStatusError(
        err instanceof Error ? err.message : 'Unable to reach admin service.'
      );
      setStatus({
        needsBootstrap: false,
        authenticated: false,
        csrfToken: null,
        expiresAt: null,
        passwordUpdatedAt: null,
        lastLoginAt: null,
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const login = async (password: string) => {
    const res = await adminApi.request<{ authenticated: boolean; csrfToken: string; expiresAt: string }>(
      '/login',
      {
        method: 'POST',
        body: JSON.stringify({ password }),
      }
    );
    adminApi.setCsrfToken(res.csrfToken);
    const verifiedStatus = await refreshStatus();
    if (!verifiedStatus?.authenticated) {
      throw new Error(
        'Sign-in succeeded, but your browser did not retain the admin session cookie. Please allow cookies for this site and try again.'
      );
    }
  };

  const bootstrap = async (bootstrapSecret: string, password: string) => {
    await adminApi.request('/bootstrap', {
      method: 'POST',
      headers: { 'X-Admin-Bootstrap-Secret': bootstrapSecret },
      body: JSON.stringify({ password }),
    });
    await refreshStatus();
  };

  const logout = async () => {
    try {
      await adminApi.request('/logout', { method: 'POST' });
    } finally {
      adminApi.setCsrfToken(null);
      setStatus((prev) => ({
        ...prev,
        authenticated: false,
        csrfToken: null,
        expiresAt: null,
      }));
    }
  };

  return (
    <AdminAuthContext.Provider
      value={{
        loading,
        needsBootstrap: status.needsBootstrap,
        authenticated: status.authenticated,
        statusError,
        expiresAt: status.expiresAt,
        passwordUpdatedAt: status.passwordUpdatedAt,
        lastLoginAt: status.lastLoginAt,
        refreshStatus,
        login,
        bootstrap,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
