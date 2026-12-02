"use client";

import { useEffect } from "react";

/** Registra el service worker (public/sw.js) solo en producción, para no interferir con `next dev`. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((e) => console.error("Service worker:", e));
  }, []);
  return null;
}
