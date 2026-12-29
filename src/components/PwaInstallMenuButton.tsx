"use client";

import { useEffect, useState } from "react";
import {
  clearDeferredInstallPrompt,
  getDeferredInstallPrompt,
  isIosDevice,
  isPwaInstalled,
  isStandaloneDisplay,
  setPwaInstalled,
  subscribePwaInstall,
} from "@/src/lib/pwa-install";

export function PwaInstallMenuButton() {
  const [installed, setInstalled] = useState(false);
  const [guide, setGuide] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const sync = () => {
      setInstalled(isPwaInstalled() || isStandaloneDisplay());
      setTick((value) => value + 1);
    };
    sync();
    return subscribePwaInstall(sync);
  }, []);

  async function handleInstall() {
    if (installed) return;

    const deferred = getDeferredInstallPrompt();
    if (deferred) {
      setBusy(true);
      setGuide(null);
      try {
        await deferred.prompt();
        const choice = await deferred.userChoice;
        if (choice.outcome === "accepted") setPwaInstalled(true);
        clearDeferredInstallPrompt();
      } finally {
        setBusy(false);
      }
      return;
    }

    if (isIosDevice()) {
      setGuide("Safari 공유 버튼을 누른 뒤 ‘홈 화면에 추가’를 선택하면 설치됩니다.");
      return;
    }

    setGuide("브라우저 메뉴에서 ‘앱 설치’ 또는 ‘바로가기 만들기’를 선택하세요. Chrome은 주소창의 설치 아이콘도 사용할 수 있습니다.");
  }

  if (installed) {
    return (
      <button type="button" className="is-installed" disabled>
        설치됨
      </button>
    );
  }

  return (
    <>
      <button type="button" onClick={() => void handleInstall()} disabled={busy}>
        {busy ? "설치 중…" : "앱 설치"}
      </button>
      {guide ? <p className="yk-play-menu-note yk-play-menu-install-guide">{guide}</p> : null}
    </>
  );
}
