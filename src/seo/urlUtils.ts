export const DOMAIN = "https://quizforge.in";

/**
 * Normalizes a URL or pathname into a clean canonical QuizForge URL.
 * - Strips query parameters (?utm=...) and hash fragments (#...)
 * - Deduplicates multiple slashes (e.g. /blog// -> /blog)
 * - Homepage -> https://quizforge.in/
 * - Subpaths -> https://quizforge.in/subpath (no trailing slash)
 */
export function normalizeUrl(input?: string): string {
  let path = "";

  if (input) {
    if (input.startsWith("http://") || input.startsWith("https://")) {
      try {
        const parsed = new URL(input);
        path = parsed.pathname;
      } catch {
        path = input.replace(/^https?:\/\/[^\/]+/, "");
      }
    } else {
      path = input;
    }
  } else if (typeof window !== "undefined") {
    path = window.location.pathname;
  }

  // Strip query parameters and fragments
  path = path.split("?")[0].split("#")[0];

  // Replace multiple consecutive slashes with a single slash
  path = path.replace(/\/+/g, "/");

  // Handle root vs subpath
  if (!path || path === "/") {
    return `${DOMAIN}/`;
  }

  // Strip trailing slash for subpaths
  const cleanSubpath = path.replace(/\/$/, "");
  return `${DOMAIN}${cleanSubpath}`;
}
