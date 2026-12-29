"use client";

import { useEffect } from "react";
import {
  captureBeforeInstallPrompt,
  isStandaloneDisplay,
  setPwaInstalled,
} from "@/src/lib/pwa-install";

export function PwaRoot() {
  useEffect(() => {
    if (isStandaloneDisplay()) setPwaInstalled(true);

    const onBeforeInstall = (event: Event) => {
      captureBeforeInstallPrompt(event);
    };
    const onInstalled = () => {
      setPwaInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
        /* Install prompt can still appear on some desktop browsers without SW. */
      });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  return null;
}
