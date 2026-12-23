"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "./BrandLogo";
import { COMPANY } from "@/src/lib/company";
import { BrandCast } from "@/src/components/cast/BrandCast";

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const id = loginId.trim();
    try {
      if (id.length < 3 || password.length < 4) {
        throw new Error("아이디 3자, 비밀번호 4자 이상 필요합니다.");
      }
      if (mode === "signup") {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            loginId: id,
            password,
            nickname: nickname.trim() || id,
          }),
        });
        let data: { error?: string } = {};
        try {
          data = (await res.json()) as { error?: string };
        } catch {
          /* ignore non-JSON error bodies */
        }
        if (!res.ok) throw new Error(data.error ?? "가입 실패");
      }
      const result = await signIn("credentials", {
        loginId: id,
        password,
        redirect: false,
        callbackUrl: "/yard",
      });
      if (result?.error) {
        if (mode === "signup") {
          setMode("login");
          throw new Error("기지는 만들어졌습니다. 같은 아이디로 다시 로그인해 주세요.");
        }
        throw new Error(
          "아이디 또는 비밀번호를 확인해 주세요. 처음이면 아래 ‘기지 만들기’를 눌러 주세요.",
        );
      }
      router.push("/yard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인 실패");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="yk-keyart mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-4">
      <div className="yk-login-cast">
        <BrandCast brandId="yanmar" size={86} driving working />
        <BrandCast brandId="hamm" size={80} working delay={0.2} />
        <BrandCast brandId="johndeere" size={84} driving working delay={0.35} />
      </div>
      <div className="yk-panel px-5 py-6">
        <BrandLogo className="h-9 w-auto" />
        <h1 className="mt-3 text-2xl font-black">YK BASE 입장</h1>
        <p className="mt-1 text-sm text-slate-700">{COMPANY.tagline}</p>
        <form className="mt-4 grid gap-3" onSubmit={onSubmit}>
          <input
            className="min-h-12 rounded-xl border-2 border-slate-800 px-3"
            placeholder="아이디 (3자 이상)"
            autoComplete="username"
            value={loginId}
            onChange={(e) => setLoginId(e.target.value)}
          />
          {mode === "signup" ? (
            <input
              className="min-h-12 rounded-xl border-2 border-slate-800 px-3"
              placeholder="소장 이름"
              autoComplete="nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          ) : null}
          <input
            className="min-h-12 rounded-xl border-2 border-slate-800 px-3"
            placeholder="비밀번호 (4자 이상)"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error ? <p className="text-sm font-bold text-red-700">{error}</p> : null}
          <button className="yk-btn" disabled={busy} type="submit">
            {mode === "login" ? "기지로 들어가기" : "새 기지 만들기"}
          </button>
        </form>
        <button
          className="mt-3 text-sm font-bold text-[var(--yk-blue)]"
          type="button"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
        >
          {mode === "login" ? "처음이면 기지 만들기" : "이미 기지가 있으면 로그인"}
        </button>
      </div>
    </main>
  );
}
