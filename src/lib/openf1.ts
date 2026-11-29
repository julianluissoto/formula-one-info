import { cacheLife } from "next/cache";
import { drivers } from "@/data/drivers";
import { getTeam } from "@/data/teams";
import { openf1OrNull as get } from "./openf1-client";
import { readStored, writeStored } from "./store";

// Mejor vuelta por sesión para la tarjeta de la próxima carrera (cliente en openf1-client.ts).
const HOUR = 3_600_000;

type ApiSession = { session_key: number; session_name: string; date_start: string; date_end: string };
type ApiResult = { driver_number: number; duration: number | (number | null)[] | null; position: number | null };
type ApiLap = { driver_number: number; lap_duration: number | null };
type ApiDriver = { driver_number: number; full_name: string; team_name: string | null; team_colour: string | null };

export type SessionBest = { time: string; driver: string; slug: string | null; team: string; color: string };
/** Mejor vuelta de cada sesión, con la hora de inicio de la sesión como clave. */
export type SessionBests = Record<string, SessionBest | null>;

/** 83.456 → "1:23.456" */
const lapTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, "0")}`;

const title = (name: string) => name.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());

async function best(session: ApiSession): Promise<SessionBest | null | undefined> {
  const isRace = /^(Race|Sprint)$/.test(session.session_name);
  let number: number, seconds: number;
  if (isRace) {
    // En carrera, session_result trae el tiempo total: la vuelta rápida sale de las vueltas.
    const laps = await get<ApiLap[]>(`/laps?session_key=${session.session_key}&lap_duration>0`);
    if (!laps) return undefined;
    const top = laps.reduce<ApiLap | null>((a, l) => (l.lap_duration && (!a || l.lap_duration < a.lap_duration!) ? l : a), null);
    if (!top) return null;
    [number, seconds] = [top.driver_number, top.lap_duration!];
  } else {
    // En prácticas es la mejor vuelta; en clasificación, una lista con Q1, Q2 y Q3.
    const rows = await get<ApiResult[]>(`/session_result?session_key=${session.session_key}`);
    if (!rows) return undefined;
    const times = rows.flatMap((r) => (Array.isArray(r.duration) ? r.duration : [r.duration]).filter((d): d is number => !!d).map((d) => [r.driver_number, d] as const));
    if (!times.length) return null;
    [number, seconds] = times.reduce((a, t) => (t[1] < a[1] ? t : a));
  }

  const local = drivers.find((d) => d.number === number && d.role === "titular") ?? drivers.find((d) => d.number === number);
  const team = local && getTeam(local.teams[0]);
  if (local && team) return { time: lapTime(seconds), driver: local.name, slug: local.slug, team: team.name, color: team.color };
  const api = (await get<ApiDriver[]>(`/drivers?session_key=${session.session_key}&driver_number=${number}`))?.[0];
  return { time: lapTime(seconds), driver: api ? title(api.full_name) : `#${number}`, slug: null, team: api?.team_name ?? "", color: api?.team_colour ? `#${api.team_colour}` : "#a3aab6" };
}

/** Margen tras el final de una sesión para dar su resultado por definitivo y guardarlo. */
const SETTLE = 20 * 60_000;

/**
 * Mejores vueltas de las sesiones ya terminadas de un fin de semana.
 * `sessions` son las del calendario local; se cruzan con OpenF1 por horario.
 * Los resultados definitivos quedan guardados en disco (lib/store.ts): durante una
 * sesión en vivo OpenF1 bloquea el acceso gratuito y sin eso no se verían.
 */
export async function getSessionBests(sessions: { at: string }[]): Promise<SessionBests> {
  "use cache";
  const now = Date.now();
  const first = Date.parse(sessions[0].at), last = Date.parse(sessions.at(-1)!.at);
  const day = (t: number) => new Date(t).toISOString().slice(0, 10);
  const name = `mejores-${sessions[0].at}`;
  const saved = (await readStored<SessionBests>(name)) ?? {};
  const out: SessionBests = {};
  let complete = true, changed = false;

  if (now > first) {
    let list: ApiSession[] | null | undefined; // se pide solo si falta algo
    for (const s of sessions) {
      const at = Date.parse(s.at);
      if (at > now) continue;
      if (s.at in saved) {
        out[s.at] = saved[s.at];
        continue;
      }
      if (list === undefined) list = await get<ApiSession[]>(`/sessions?date_start>=${day(first - 24 * HOUR)}&date_start<=${day(last + 24 * HOUR)}`);
      const match = list?.find((x) => Math.abs(Date.parse(x.date_start) - at) < 2 * HOUR);
      if (!match || Date.parse(match.date_end) > now) {
        complete = false; // en curso, recién terminada o sin acceso a OpenF1
        continue;
      }
      const b = await best(match);
      if (b === undefined) complete = false;
      out[s.at] = b ?? null;
      if (b !== undefined && Date.parse(match.date_end) + SETTLE < now) {
        saved[s.at] = b;
        changed = true;
      }
    }
  }
  if (changed) await writeStored(name, saved);
  // Con sesiones pendientes de publicar, se vuelve a consultar en minutos.
  if (complete && now > last + 3 * HOUR) cacheLife("days");
  else cacheLife("minutes");
  return out;
}
