import { cacheLife } from "next/cache";
import { rounds as snapshot, seasonYear, type QualiRow, type RaceRow, type Round } from "@/data/season";
import { get } from "./jolpica";
import { readStored, writeStoredIfChanged } from "./store";

// Resultados de la temporada para producción: la instantánea de season.json más las
// carreras corridas después, pedidas a Jolpica. Así no hace falta correr
// `npm run datos` ni redesplegar después de cada GP. Si Jolpica falla, se usa lo
// guardado (lib/store.ts) y, si no hay nada, la ronda queda sin resultados.

const HOUR = 3_600_000;
/** Margen tras la largada para buscar resultados: la carrera dura ~2 h y Jolpica tarda en cargarlos. */
const RESULTS_AFTER = 3 * HOUR;

type ApiResult = {
  position: string; positionText: string; grid: string; points: string; status: string;
  Driver: { driverId: string }; Constructor: { constructorId: string };
  Time?: { time: string }; FastestLap?: { rank?: string; Time?: { time: string } };
};
type ApiQuali = { position: string; Driver: { driverId: string }; Constructor: { constructorId: string }; Q1?: string; Q2?: string; Q3?: string };
type Races<K extends string, T> = { RaceTable: { Races: Record<K, T[]>[] } };

const race = (x: ApiResult): RaceRow => ({
  d: x.Driver.driverId, t: x.Constructor.constructorId, pos: +x.position, text: x.positionText, grid: +x.grid, pts: +x.points,
  time: x.Time?.time ?? x.status, fl: x.FastestLap?.Time?.time ?? null, flRank: +(x.FastestLap?.rank ?? 0),
});
const quali = (x: ApiQuali): QualiRow => ({ d: x.Driver.driverId, t: x.Constructor.constructorId, pos: +x.position, q1: x.Q1 || null, q2: x.Q2 || null, q3: x.Q3 || null });

/** Resultados de una ronda desde Jolpica; null si falla o todavía no están. */
async function fetchRound(r: Round): Promise<Pick<Round, "results" | "quali" | "sprint"> | null> {
  const path = `/${seasonYear}/${r.round}`;
  const res = await get<Races<"Results", ApiResult>>(`${path}/results.json`);
  const results = res?.RaceTable.Races[0]?.Results;
  if (!results?.length) return null;
  const q = await get<Races<"QualifyingResults", ApiQuali>>(`${path}/qualifying.json`);
  const hasSprint = r.sessions.some((s) => s.name === "Sprint");
  const sp = hasSprint ? await get<Races<"SprintResults", ApiResult>>(`${path}/sprint.json`) : null;
  return {
    results: results.map(race),
    quali: q?.RaceTable.Races[0]?.QualifyingResults?.map(quali) ?? r.quali,
    sprint: (sp?.RaceTable.Races[0]?.SprintResults ?? []).map(race),
  };
}

/** Todas las rondas de la temporada, con los resultados al día. */
export async function getSeason(): Promise<Round[]> {
  "use cache";
  const now = Date.now();
  let pending = false;

  const out = await Promise.all(
    snapshot.map(async (r) => {
      const start = Date.parse(r.sessions.at(-1)!.at);
      if (r.results.length || start + RESULTS_AFTER > now) return r;
      const name = `jolpica-${seasonYear}-${r.round}`;
      const fresh = await fetchRound(r);
      if (fresh) {
        await writeStoredIfChanged(name, fresh);
        return { ...r, ...fresh };
      }
      pending = true; // sin resultados todavía, o Jolpica no respondió
      const saved = await readStored<Pick<Round, "results" | "quali" | "sprint">>(name);
      return saved ? { ...r, ...saved } : r;
    }),
  );

  // Mientras falte alguna carrera ya corrida se reintenta seguido; si no, cada pocas horas
  // (Jolpica puede corregir resultados por sanciones).
  if (pending) cacheLife("minutes");
  else cacheLife("hours");
  return out;
}
