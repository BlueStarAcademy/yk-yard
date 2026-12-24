import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { handlers } from "@/src/lib/auth";
import {
  SESSION_COOKIE,
  rewriteAuthResponse,
  wantsPersistentSession,
} from "@/src/lib/login-session";

async function readPersistFlag(req: NextRequest, fromForm: boolean) {
  if (fromForm) {
    const form = await req.clone().formData().catch(() => null);
    if (form?.has("remember")) return form.get("remember") === "1";
  }
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    cookieName: SESSION_COOKIE,
    salt: SESSION_COOKIE,
    secureCookie: process.env.NODE_ENV === "production",
  });
  return wantsPersistentSession(token?.remember);
}

export async function GET(req: NextRequest) {
  const res = await handlers.GET(req);
  return rewriteAuthResponse(res, await readPersistFlag(req, false));
}

export async function POST(req: NextRequest) {
  const persist = await readPersistFlag(req, true);
  const res = await handlers.POST(req);
  return rewriteAuthResponse(res, persist);
}
