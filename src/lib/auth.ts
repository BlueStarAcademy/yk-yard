import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { decode as decodeJwt, encode as encodeJwt } from "next-auth/jwt";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import {
  BROWSER_SESSION_MAX_AGE,
  REMEMBER_MAX_AGE,
  wantsPersistentSession,
} from "./login-session";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      loginId: string;
      nickname: string;
      email?: string | null;
    };
  }

  interface User {
    id: string;
    loginId: string;
    nickname: string;
    remember?: boolean;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  session: { strategy: "jwt", maxAge: REMEMBER_MAX_AGE },
  jwt: {
    encode: (params) =>
      encodeJwt({
        ...params,
        maxAge: wantsPersistentSession(params.token?.remember)
          ? REMEMBER_MAX_AGE
          : BROWSER_SESSION_MAX_AGE,
      }),
    decode: decodeJwt,
  },
  pages: { signIn: "/login" },
  cookies: {
    sessionToken: {
      name: "yk-base.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        // HTTPS(Railway)에서는 secure 쿠키가 필요. 로컬 http는 false.
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  providers: [
    Credentials({
      credentials: {
        loginId: { label: "아이디", type: "text" },
        password: { label: "비밀번호", type: "password" },
        remember: { label: "자동 로그인", type: "text" },
      },
      authorize: async (credentials) => {
        const loginId = String(credentials?.loginId ?? "").trim();
        const password = String(credentials?.password ?? "");
        if (!loginId || !password) return null;
        const user = await prisma.user.findUnique({ where: { loginId } });
        if (!user) return null;
        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;
        return {
          id: user.id,
          loginId: user.loginId,
          nickname: user.nickname,
          remember: String(credentials?.remember ?? "") === "1",
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.loginId = user.loginId;
        token.nickname = user.nickname;
        token.remember = user.remember === true;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = String(token.sub ?? "");
      session.user.loginId = String(token.loginId ?? "");
      session.user.nickname = String(token.nickname ?? "");
      return session;
    },
  },
});
