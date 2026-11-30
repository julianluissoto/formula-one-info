"use client";

import { useEffect, useState } from "react";

const SEEN = "visita-contada";

/** Cantidad de visitas: suma una por navegador por día (fecha local). No muestra nada si el contador no está configurado. */
export function VisitCounter() {
  const [visits, setVisits] = useState<number | null>(null);

  useEffect(() => {
    const now = new Date();
    const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    let counted = false;
    try {
      counted = localStorage.getItem(SEEN) === today;
    } catch {}
    fetch("/api/visitas", { method: counted ? "GET" : "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { visits?: number } | null) => {
        if (typeof d?.visits !== "number") return;
        setVisits(d.visits);
        try {
          localStorage.setItem(SEEN, today);
        } catch {}
      })
      .catch(() => {});
  }, []);

  if (visits === null) return null;
  return (
    <span className="tabular-nums">
      <b className="text-ink">{visits.toLocaleString("es-AR")}</b> {visits === 1 ? "visita" : "visitas"}
    </span>
  );
}
