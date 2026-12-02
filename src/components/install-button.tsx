"use client";

import { useEffect, useState } from "react";

// Botón "Instalar app". Aparece solo cuando el navegador avisa que se puede instalar con un
// clic (evento beforeinstallprompt: Chrome, Edge, Android). No se muestra:
// - si la app ya está instalada o se abrió como app (el navegador no manda el aviso);
// - en Safari, que no tiene instalación con un clic (como recomienda la guía de PWA de Next).
//
// Chrome suele mandar el aviso apenas carga la página, antes de que React active el header.
// Por eso `installCapture` (lib/install-capture.ts, script en línea del layout) lo atrapa primero y lo guarda en
// window.__instalar; el botón lo lee al montarse y escucha el evento "instalable" si llega después.

type InstallPrompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
declare global {
  interface Window { __instalar?: InstallPrompt | null }
}


export function InstallButton({ className = "" }: { className?: string }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    const sync = () => setPrompt(window.__instalar ?? null);
    sync();
    addEventListener("instalable", sync);
    return () => removeEventListener("instalable", sync);
  }, []);

  if (!prompt) return null;
  return (
    <button
      type="button"
      className={`flex shrink-0 items-center gap-1.5 rounded-full border-2 border-white/80 p-1.5 text-sm sm:px-3 sm:py-1 font-bold text-white uppercase transition-colors hover:bg-white hover:text-asphalt ${className}`}
      onClick={async () => {
        await prompt.prompt();
        await prompt.userChoice;
        window.__instalar = null; // el aviso sirve una vez; si lo rechazan, el navegador puede volver a ofrecerlo
        setPrompt(null);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" />
      </svg>
      {/* En el celular, solo el ícono: el header es angosto. */}
      <span className="max-sm:sr-only">Instalar</span>
      <span className="sr-only"> la app</span>
    </button>
  );
}
