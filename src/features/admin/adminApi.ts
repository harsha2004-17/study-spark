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
    const isHtmlResponse = /<!doctype|<html/i.test(text);

    let json: Record<string, unknown> = {};
    if (!isHtmlResponse && text) {
      try {
        json = JSON.parse(text) as Record<string, unknown>;
      } catch {
        json = {};
      }
    }

    if (!res.ok) {
      let errMsg: string;
      if (typeof json.error === 'string' && json.error.trim()) {
        errMsg = json.error;
      } else if (res.status === 404) {
        errMsg =
          'Admin service endpoint was not found. Please ensure the latest site and backend proxy are deployed.';
      } else if (res.status >= 500) {
        errMsg = 'Admin service is temporarily unavailable. Please try again shortly.';
      } else {
        errMsg = `Admin request failed (${res.status}).`;
      }

      const err = new Error(errMsg) as Error & { status?: number; needsBootstrap?: boolean };
      err.status = res.status;
      err.needsBootstrap = Boolean(json.needsBootstrap);
      throw err;
    }

    if (isHtmlResponse) {
      throw new Error(
        'Admin endpoint returned an unexpected page instead of API data. Please check deployment routing.'
      );
    }

    return json as T;
  }
}

export const adminApi = new AdminApiClient();
