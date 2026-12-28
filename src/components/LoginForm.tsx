"use client";

import { FormEvent, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "./BrandLogo";
import { COMPANY } from "@/src/lib/company";
import { BrandCast } from "@/src/components/cast/BrandCast";

const SAVED_ID_KEY = "yk-base.saved-login-id";
const REMEMBER_ID_KEY = "yk-base.remember-id";
const AUTO_LOGIN_KEY = "yk-base.auto-login";

function readFlag(key: string, fallback: boolean) {
  const raw = window.localStorage.getItem(key);
  if (raw == null) return fallback;
  return raw === "1";
}

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [rememberId, setRememberId] = useState(true);
  const [autoLogin, setAutoLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const savedRemember = readFlag(REMEMBER_ID_KEY, true);
    const savedAuto = readFlag(AUTO_LOGIN_KEY, true);
    const savedId = window.localStorage.getItem(SAVED_ID_KEY) ?? "";
    setRememberId(savedRemember || savedAuto);
    setAutoLogin(savedAuto);
    if ((savedRemember || savedAuto) && savedId) setLoginId(savedId);
    setReady(true);
  }, []);

  function persistPrefs(id: string, nextRemember: boolean, nextAuto: boolean) {
    window.localStorage.setItem(REMEMBER_ID_KEY, nextRemember ? "1" : "0");
    window.localStorage.setItem(AUTO_LOGIN_KEY, nextAuto ? "1" : "0");
    if (nextRemember) window.localStorage.setItem(SAVED_ID_KEY, id);
    else window.localStorage.removeItem(SAVED_ID_KEY);
  }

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
        remember: autoLogin ? "1" : "0",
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
      persistPrefs(id, rememberId || autoLogin, autoLogin);
      router.push("/yard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인 실패");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="yk-login">
      <div className="yk-login-sky" aria-hidden="true" />
      <div className="yk-login-cast">
        <BrandCast brandId="yanmar" size={92} driving working />
        <BrandCast brandId="hamm" size={84} working delay={0.2} />
        <BrandCast brandId="johndeere" size={90} driving working delay={0.35} />
      </div>
      <section className="yk-login-card">
        <p className="yk-login-kicker">YK건기 공식 기지</p>
        <BrandLogo className="yk-login-logo" />
        <h1>{mode === "login" ? "YK건기 최후의 현장(TD)" : "새 기지 만들기"}</h1>
        <p className="yk-login-lead">{COMPANY.tagline}</p>
        <form className="yk-login-form" onSubmit={onSubmit}>
          <label className="yk-login-field">
            <span>아이디</span>
            <input
              placeholder="3자 이상"
              autoComplete="username"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
            />
          </label>
          {mode === "signup" ? (
            <label className="yk-login-field">
              <span>소장 이름</span>
              <input
                placeholder="기지에 표시될 이름"
                autoComplete="nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
              />
            </label>
          ) : null}
          <label className="yk-login-field">
            <span>비밀번호</span>
            <span className="yk-login-secret">
              <input
                placeholder="4자 이상"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="yk-login-eye"
                onClick={() => setShowPassword((open) => !open)}
              >
                {showPassword ? "숨김" : "보기"}
              </button>
            </span>
          </label>
          {mode === "login" ? (
            <div className="yk-login-opts">
              <label className={`yk-login-check${rememberId ? " is-on" : ""}`}>
                <input
                  type="checkbox"
                  checked={rememberId}
                  disabled={!ready}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setRememberId(next);
                    if (!next) setAutoLogin(false);
                  }}
                />
                <span>아이디 저장</span>
              </label>
              <label className={`yk-login-check${autoLogin ? " is-on" : ""}`}>
                <input
                  type="checkbox"
                  checked={autoLogin}
                  disabled={!ready}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setAutoLogin(next);
                    if (next) setRememberId(true);
                  }}
                />
                <span>자동 로그인</span>
              </label>
            </div>
          ) : null}
          {error ? <p className="yk-login-error">{error}</p> : null}
          <button className="yk-login-submit" disabled={busy} type="submit">
            {busy ? "확인 중..." : mode === "login" ? "기지로 들어가기" : "새 기지 만들기"}
          </button>
        </form>
        <button
          className="yk-login-switch"
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError("");
          }}
        >
          {mode === "login" ? "처음이면 기지 만들기" : "이미 기지가 있으면 로그인"}
        </button>
      </section>
    </main>
  );
}
