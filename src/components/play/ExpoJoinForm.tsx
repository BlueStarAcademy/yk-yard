"use client";

import { useState } from "react";

type Player = {
  loginId: string;
  tickets: number;
  ticketMax: number;
  nextMs: number;
};

type Mode = "signup" | "login" | "findId" | "findPw" | "resetPw";

const CONSENT = `YK건기 Games 전시 게임 「퍼펙트 로드」 참가를 위해 아래 개인정보를 수집·이용합니다.

1. 수집 항목: 이름(실명), 연락처, 아이디, 비밀번호
2. 이용 목적: 참가자 확인, 중복 가입 방지, 도전 횟수 관리, 랭킹 표시
3. 보유 기간: 전시 운영 종료 후 30일까지 보관한 뒤 파기합니다.
4. 동의를 거부할 수 있으나, 거부하면 게임에 참가할 수 없습니다.

비밀번호는 암호화해 저장하며, 랭킹에는 아이디만 표시합니다.`;

const MODE_LABEL: Record<Mode, string> = {
  signup: "참가 등록",
  login: "다시 참가",
  findId: "아이디 찾기",
  findPw: "비밀번호 찾기",
  resetPw: "비밀번호 재등록",
};

export function ExpoJoinForm({
  onDone,
  onClose,
}: {
  onDone: (player: Player) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<Mode>("signup");
  const [consent, setConsent] = useState(false);
  const [realName, setRealName] = useState("");
  const [phone, setPhone] = useState("");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [idNote, setIdNote] = useState("");
  const [phoneNote, setPhoneNote] = useState("");
  const [idTaken, setIdTaken] = useState(false);
  const [phoneTaken, setPhoneTaken] = useState(false);
  const [foundId, setFoundId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
    setNotice("");
    setIdNote("");
    setPhoneNote("");
    setIdTaken(false);
    setPhoneTaken(false);
    setFoundId("");
    setPassword("");
    setPasswordConfirm("");
  }

  async function check(field: "loginId" | "phone") {
    const query = field === "loginId" ? `loginId=${encodeURIComponent(loginId.trim())}` : `phone=${encodeURIComponent(phone)}`;
    const res = await fetch(`/api/expo/check?${query}`);
    const data = (await res.json()) as { available?: boolean; taken?: boolean; error?: string | null };
    const note = data.available ? "사용할 수 있습니다." : data.error || "사용할 수 없습니다.";
    if (field === "loginId") {
      setIdNote(note);
      setIdTaken(!!data.taken);
    } else {
      setPhoneNote(note);
      setPhoneTaken(!!data.taken);
    }
    return !!data.available;
  }

  async function submitSignup(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const idOk = await check("loginId");
      const phoneOk = await check("phone");
      if (!idOk || !phoneOk) return;
      const res = await fetch("/api/expo/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consent, realName, phone, loginId, password, passwordConfirm }),
      });
      const data = (await res.json()) as { player?: Player; error?: string; field?: string; taken?: boolean };
      if (!res.ok || !data.player) {
        if (data.taken && data.field === "loginId") {
          setIdTaken(true);
          setIdNote(data.error || "이미 등록한 아이디입니다.");
        }
        if (data.taken && data.field === "phone") {
          setPhoneTaken(true);
          setPhoneNote(data.error || "이미 등록한 전화번호입니다.");
        }
        setError(data.error || "가입하지 못했습니다.");
        return;
      }
      onDone(data.player);
    } catch {
      setError("잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function submitLogin(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/expo/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId, password }),
      });
      const data = (await res.json()) as { player?: Player; error?: string };
      if (!res.ok || !data.player) {
        setError(data.error || "들어가지 못했습니다.");
        return;
      }
      onDone(data.player);
    } catch {
      setError("잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function submitFindId(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setFoundId("");
    setBusy(true);
    try {
      const res = await fetch("/api/expo/find-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ realName, phone }),
      });
      const data = (await res.json()) as { loginId?: string; error?: string };
      if (!res.ok || !data.loginId) {
        setError(data.error || "아이디를 찾지 못했습니다.");
        return;
      }
      setFoundId(data.loginId);
    } catch {
      setError("잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function submitFindPw(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/expo/find-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ realName, phone, loginId }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "참가자를 확인하지 못했습니다.");
        return;
      }
      setPassword("");
      setPasswordConfirm("");
      setMode("resetPw");
    } catch {
      setError("잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function submitResetPw(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/expo/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ realName, phone, loginId, password, passwordConfirm }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "비밀번호를 바꾸지 못했습니다.");
        return;
      }
      switchMode("login");
      setNotice("비밀번호를 다시 등록했습니다.");
    } catch {
      setError("잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  const findLinks = (
    <div className="yk-expo-join-links">
      <button type="button" onClick={() => switchMode("findId")}>
        아이디 찾기
      </button>
      <button type="button" onClick={() => switchMode("findPw")}>
        비밀번호 찾기
      </button>
    </div>
  );

  return (
    <div data-modal="expo-join" className="yk-expo-card yk-expo-join">
      <button type="button" className="yk-expo-join-close" aria-label="닫기" onClick={onClose}>
        ×
      </button>
      <div className="yk-modal-title yk-modal-join-head" data-modal-header>
        <p>{MODE_LABEL[mode]}</p>
        <h2>퍼펙트 로드</h2>
      </div>
      {mode === "signup" ? (
        <form onSubmit={submitSignup}>
          <div data-modal-scroll className="yk-expo-join-body">
            <div className="yk-expo-consent">{CONSENT}</div>
            <label className="yk-expo-check">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
              개인정보 수집·이용에 동의합니다
            </label>
            <label>
              이름(실명)
              <input value={realName} onChange={(event) => setRealName(event.target.value)} autoComplete="name" />
            </label>
            <label>
              연락처
              <span className="yk-expo-join-row">
                <input
                  className={phoneTaken ? "is-taken" : undefined}
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    setPhoneTaken(false);
                    setPhoneNote("");
                  }}
                  inputMode="tel"
                  autoComplete="tel"
                />
                <button type="button" onClick={() => check("phone")}>
                  중복확인
                </button>
              </span>
              {phoneNote ? <small className={phoneTaken ? "is-taken" : undefined}>{phoneNote}</small> : null}
            </label>
            <label>
              아이디
              <span className="yk-expo-join-row">
                <input
                  className={idTaken ? "is-taken" : undefined}
                  value={loginId}
                  onChange={(event) => {
                    setLoginId(event.target.value);
                    setIdTaken(false);
                    setIdNote("");
                  }}
                  autoComplete="username"
                />
                <button type="button" onClick={() => check("loginId")}>
                  중복확인
                </button>
              </span>
              {idNote ? <small className={idTaken ? "is-taken" : undefined}>{idNote}</small> : null}
            </label>
            <label>
              비밀번호
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
            </label>
            <label>
              비밀번호 확인
              <input
                type="password"
                value={passwordConfirm}
                onChange={(event) => setPasswordConfirm(event.target.value)}
                autoComplete="new-password"
              />
            </label>
          </div>
          <div className="yk-expo-join-actions">
            {error ? <p className="yk-expo-join-error">{error}</p> : null}
            <button type="submit" className="yk-expo-start" disabled={busy}>
              등록하고 시작 화면으로
            </button>
            <button type="button" className="yk-expo-card-sub" onClick={() => switchMode("login")}>
              이미 등록한 아이디로 들어가기
            </button>
            {findLinks}
          </div>
        </form>
      ) : null}
      {mode === "login" ? (
        <form onSubmit={submitLogin}>
          <div data-modal-scroll className="yk-expo-join-body">
            <label>
              아이디
              <input value={loginId} onChange={(event) => setLoginId(event.target.value)} autoComplete="username" />
            </label>
            <label>
              비밀번호
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
            </label>
          </div>
          <div className="yk-expo-join-actions">
            {notice ? <p className="yk-expo-join-note">{notice}</p> : null}
            {error ? <p className="yk-expo-join-error">{error}</p> : null}
            <button type="submit" className="yk-expo-start" disabled={busy}>
              시작 화면으로
            </button>
            <button type="button" className="yk-expo-card-sub" onClick={() => switchMode("signup")}>
              새로 등록하기
            </button>
            {findLinks}
          </div>
        </form>
      ) : null}
      {mode === "findId" ? (
        <form onSubmit={submitFindId}>
          <div data-modal-scroll className="yk-expo-join-body">
            <label>
              이름(실명)
              <input value={realName} onChange={(event) => setRealName(event.target.value)} autoComplete="name" />
            </label>
            <label>
              휴대폰 번호
              <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" autoComplete="tel" />
            </label>
            {foundId ? (
              <p className="yk-expo-join-found">
                아이디는 <b>{foundId}</b> 입니다.
              </p>
            ) : null}
          </div>
          <div className="yk-expo-join-actions">
            {error ? <p className="yk-expo-join-error">{error}</p> : null}
            <button type="submit" className="yk-expo-start" disabled={busy}>
              아이디 찾기
            </button>
            <button type="button" className="yk-expo-card-sub" onClick={() => switchMode("login")}>
              다시 참가로 돌아가기
            </button>
          </div>
        </form>
      ) : null}
      {mode === "findPw" ? (
        <form onSubmit={submitFindPw}>
          <div data-modal-scroll className="yk-expo-join-body">
            <label>
              이름(실명)
              <input value={realName} onChange={(event) => setRealName(event.target.value)} autoComplete="name" />
            </label>
            <label>
              휴대폰 번호
              <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" autoComplete="tel" />
            </label>
            <label>
              아이디
              <input value={loginId} onChange={(event) => setLoginId(event.target.value)} autoComplete="username" />
            </label>
          </div>
          <div className="yk-expo-join-actions">
            {error ? <p className="yk-expo-join-error">{error}</p> : null}
            <button type="submit" className="yk-expo-start" disabled={busy}>
              비밀번호 찾기
            </button>
            <button type="button" className="yk-expo-card-sub" onClick={() => switchMode("login")}>
              다시 참가로 돌아가기
            </button>
          </div>
        </form>
      ) : null}
      {mode === "resetPw" ? (
        <form onSubmit={submitResetPw}>
          <div data-modal-scroll className="yk-expo-join-body">
            <label>
              새롭게 변경할 비밀번호
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
            </label>
            <label>
              비밀번호 재확인
              <input
                type="password"
                value={passwordConfirm}
                onChange={(event) => setPasswordConfirm(event.target.value)}
                autoComplete="new-password"
              />
            </label>
          </div>
          <div className="yk-expo-join-actions">
            {error ? <p className="yk-expo-join-error">{error}</p> : null}
            <button type="submit" className="yk-expo-start" disabled={busy}>
              비밀번호 재등록
            </button>
            <button type="button" className="yk-expo-card-sub" onClick={() => switchMode("login")}>
              다시 참가로 돌아가기
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
