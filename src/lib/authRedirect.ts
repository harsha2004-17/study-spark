export const SAFE_AUTH_PREFIXES = [
  '/dashboard',
  '/upload',
  '/quizzes',
  '/topic-practice',
  '/review',
  '/analytics',
  '/settings',
  '/share/',
  '/quiz/',
  '/document/',
] as const;

const PRODUCTION_ALLOWED_ORIGINS = new Set([
  'https://quizforge.in',
  'https://www.quizforge.in',
]);

const NETLIFY_PREVIEW_ORIGIN_RE = /^https:\/\/[a-z0-9-]+--[a-z0-9-]+\.netlify\.app$/i;
const LOCAL_DEV_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

const SENSITIVE_AUTH_PARAMS = [
  'access_token',
  'refresh_token',
  'provider_token',
  'provider_refresh_token',
  'expires_in',
  'expires_at',
  'token_type',
  'code',
  'error',
  'error_code',
  'error_description',
] as const;

/**
 * Validates that a post-login path is strictly an internal allowlisted app path.
 * Blocks open redirects (`//evil.com`, `https://...`, `javascript:...`).
 */
export function resolveSafeNext(rawNext: string | null | undefined): string {
  if (!rawNext || typeof rawNext !== 'string') return '/dashboard';
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/dashboard';
  return SAFE_AUTH_PREFIXES.some((prefix) => trimmed.startsWith(prefix))
    ? trimmed
    : '/dashboard';
}

function normalizeOrigin(urlOrOrigin: string | undefined | null): string | null {
  if (!urlOrOrigin || typeof urlOrOrigin !== 'string') return null;
  try {
    const parsed = new URL(urlOrOrigin.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export interface OriginEnvConfig {
  isProd?: boolean;
  siteUrl?: string;
  devUrl?: string;
  browserOrigin?: string;
}

/**
 * Resolves the canonical, environment-safe application origin for OAuth & email callbacks.
 * Never returns localhost in production.
 */
export function getAllowedAppOrigin(overrides?: OriginEnvConfig): string {
  const isProd = overrides?.isProd ?? Boolean(import.meta.env.PROD);
  const configuredSiteOrigin = normalizeOrigin(
    overrides?.siteUrl ?? (import.meta.env.VITE_SITE_URL as string | undefined)
  );
  const configuredDevOrigin = normalizeOrigin(
    overrides?.devUrl ?? (import.meta.env.VITE_DEV_URL as string | undefined)
  );
  const browserOrigin = normalizeOrigin(
    overrides?.browserOrigin ??
      (typeof window !== 'undefined' ? window.location.origin : undefined)
  );

  if (isProd) {
    // Allow configured production origin, canonical QuizForge domain, or Netlify deploy previews
    if (browserOrigin) {
      if (
        PRODUCTION_ALLOWED_ORIGINS.has(browserOrigin) ||
        NETLIFY_PREVIEW_ORIGIN_RE.test(browserOrigin) ||
        (configuredSiteOrigin &&
          !LOCAL_DEV_ORIGIN_RE.test(configuredSiteOrigin) &&
          browserOrigin === configuredSiteOrigin)
      ) {
        return browserOrigin;
      }
    }
    if (configuredSiteOrigin && !LOCAL_DEV_ORIGIN_RE.test(configuredSiteOrigin)) {
      return configuredSiteOrigin;
    }
    return 'https://quizforge.in';
  }

  // Development mode: prefer active localhost browser origin, then configured dev URL, then Vite default
  if (browserOrigin && LOCAL_DEV_ORIGIN_RE.test(browserOrigin)) {
    return browserOrigin;
  }
  if (configuredDevOrigin && LOCAL_DEV_ORIGIN_RE.test(configuredDevOrigin)) {
    return configuredDevOrigin;
  }
  if (configuredSiteOrigin && LOCAL_DEV_ORIGIN_RE.test(configuredSiteOrigin)) {
    return configuredSiteOrigin;
  }
  return 'http://localhost:5173';
}

/**
 * Builds the validated OAuth / email verification callback URL, preserving safe `next`.
 */
export function getAuthCallbackUrl(
  nextPath?: string | null,
  overrides?: OriginEnvConfig
): string {
  const origin = getAllowedAppOrigin(overrides);
  const safeNext = resolveSafeNext(nextPath);
  const url = new URL('/auth/callback', origin);
  if (safeNext !== '/dashboard') {
    url.searchParams.set('next', safeNext);
  }
  return url.toString();
}

export function hasSensitiveAuthParams(urlLike?: string): boolean {
  const target =
    urlLike ??
    (typeof window !== 'undefined'
      ? `${window.location.search}${window.location.hash}`
      : '');
  if (!target) return false;
  return SENSITIVE_AUTH_PARAMS.some(
    (key) => target.includes(`${key}=`)
  );
}

/**
 * Removes OAuth fragments (`#access_token=...`, `#refresh_token=...`, `#provider_token=...`)
 * and PKCE/error query parameters (`?code=...`, `?error=...`) from the visible browser URL.
 */
export function stripAuthParamsFromUrl(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  const url = new URL(window.location.href);
  let changed = false;

  for (const key of SENSITIVE_AUTH_PARAMS) {
    if (url.searchParams.has(key)) {
      url.searchParams.delete(key);
      changed = true;
    }
  }

  if (url.hash && hasSensitiveAuthParams(url.hash)) {
    url.hash = '';
    changed = true;
  }

  if (changed) {
    const cleanRelative = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState({}, document.title, cleanRelative);
  }
}
