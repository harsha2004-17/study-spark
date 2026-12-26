export interface AdminStatusResponse {
  needsBootstrap: boolean;
  authenticated: boolean;
  csrfToken: string | null;
  expiresAt: string | null;
  passwordUpdatedAt: string | null;
  lastLoginAt: string | null;
}

class AdminApiClient {
  private csrfToken: string | null = null;

  setCsrfToken(token: string | null) {
    this.csrfToken = token;
  }

  getCsrfToken() {
    return this.csrfToken;
  }

  async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const method = (init.method || 'GET').toUpperCase();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };

    if (method !== 'GET' && method !== 'HEAD' && this.csrfToken) {
      headers['X-Admin-CSRF'] = this.csrfToken;
    }

    const res = await fetch(`/api/admin${path}`, {
      ...init,
      method,
      headers,
      credentials: 'include',
    });

    const text = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      json = { error: text || `HTTP ${res.status}` };
    }

    if (!res.ok) {
      const errMsg = typeof json.error === 'string' ? json.error : `Admin request failed (${res.status})`;
      const err = new Error(errMsg) as Error & { status?: number; needsBootstrap?: boolean };
      err.status = res.status;
      err.needsBootstrap = Boolean(json.needsBootstrap);
      throw err;
    }

    return json as T;
  }
}

export const adminApi = new AdminApiClient();
