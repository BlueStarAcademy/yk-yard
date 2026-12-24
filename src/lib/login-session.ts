export const SESSION_COOKIE = "yk-base.session-token";
export const REMEMBER_MAX_AGE = 30 * 24 * 60 * 60;
export const BROWSER_SESSION_MAX_AGE = 12 * 60 * 60;

export function wantsPersistentSession(remember: unknown) {
  return remember !== false;
}

function isSessionCookie(name: string) {
  return name === SESSION_COOKIE || name.startsWith(`${SESSION_COOKIE}.`);
}

function stripCookieExpiry(cookie: string) {
  return cookie.replace(/;\s*Expires=[^;]*/gi, "").replace(/;\s*Max-Age=[^;]*/gi, "");
}

export function rewriteAuthResponse(res: Response, persist: boolean) {
  if (persist) return res;
  const setCookies = res.headers.getSetCookie();
  if (setCookies.length === 0) return res;
  const headers = new Headers(res.headers);
  headers.delete("set-cookie");
  for (const cookie of setCookies) {
    const name = cookie.split("=", 1)[0]?.trim() ?? "";
    headers.append("set-cookie", isSessionCookie(name) ? stripCookieExpiry(cookie) : cookie);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}
