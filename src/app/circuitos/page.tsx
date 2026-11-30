import type { Metadata } from "next";
import Link from "next/link";
import { Track } from "@/components/track";
import { TyreBanner } from "@/components/tyres";
import { Section, formatDate } from "@/components/ui";
import { driverName } from "@/data/season";
import { getSeason } from "@/lib/season";
import { circuits } from "@/data/circuits";
import { getTeamByJolpicaId } from "@/data/teams";

export const metadata: Metadata = { title: "Circuitos" };

export default async function Page() {
  const season = await getSeason();
  const getRound = (n: number) => season.find((r) => r.round === n);
  return (
    <>
      <h1 className="text-5xl font-semibold tracking-tight">Circuitos</h1>
      <TyreBanner />
      <Section title="Calendario 2026" aside={`${circuits.length} carreras`}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {circuits.map((c) => {
            const podium = (getRound(c.round)?.results ?? []).filter((r) => r.pos <= 3).sort((a, b) => a.pos - b.pos);
            return (
            <li key={c.slug}>
              <Link href={`/circuitos/${c.slug}`} className="block h-full rounded-md bg-panel p-4 transition-colors hover:bg-panel-hover">
                <Track slug={c.slug} name={c.name} className="mx-auto mb-4 h-44 w-full" />
                <span className="flex gap-4">
                <span className="w-9 shrink-0 font-mono text-2xl font-semibold text-muted tabular-nums">{c.round}</span>
                <span className="min-w-0">
                  <span className="block font-medium">{c.name}</span>
                  <span className="block text-sm text-muted">GP de {c.gp}, {formatDate(c.date)}</span>
                  <span className="mt-2 block text-sm text-muted tabular-nums">{c.km.toLocaleString("es-AR", { minimumFractionDigits: 3 })} km, {c.turns} curvas{c.tyres && `, ${c.tyres[0]} a ${c.tyres[2]}`}</span>
                  <span className="mt-2 block text-sm"><span className="text-muted">Récord de vuelta: </span><span className="font-semibold tabular-nums">{c.record[0]}</span><span className="text-muted">, {c.record[1]} ({c.record[2]})</span></span>
                  {c.sprint && <span className="mt-1 block text-sm text-signal">Con sprint</span>}
                  {podium.length > 0 && (
                    <span className="mt-3 block border-t border-line pt-2">
                      <span className="block text-xs font-bold text-muted uppercase">Podio</span>
                      {podium.map((r) => {
                        const team = getTeamByJolpicaId(r.t);
                        return (
                          <span key={r.d} className="mt-1 flex items-center gap-2 text-sm">
                            <span className="w-6 shrink-0 font-mono font-semibold tabular-nums">{r.pos}º</span>
                            <span aria-hidden className="h-3.5 w-1 shrink-0 rounded-full" style={{ background: team?.color ?? "#a3aab6" }} />
                            <span className={r.pos === 1 ? "font-semibold" : undefined}>{driverName(r.d)}</span>
                            {team && <span className="ml-auto truncate pl-2 text-xs text-muted">{team.name}</span>}
                          </span>
                        );
                      })}
                    </span>
                  )}
                </span>
                </span>
              </Link>
            </li>
            );
          })}
        </ul>
      </Section>
    </>
  );
}
