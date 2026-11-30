import { Redis } from "@upstash/redis";
import { connection } from "next/server";

// Contador de visitas en Redis (Upstash, desde el Marketplace de Vercel).
// La integración define KV_REST_API_URL y KV_REST_API_TOKEN (o los UPSTASH_REDIS_REST_*).
// Sin esas variables responde 404 y el footer no muestra el contador.

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const KEY = "visitas";

async function respond(work: (r: Redis) => Promise<number | null>) {
  await connection();
  if (!redis) return Response.json({ error: "sin contador" }, { status: 404 });
  try {
    return Response.json({ visits: Number(await work(redis)) || 0 }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Contador:", e instanceof Error ? e.message : e);
    return Response.json({ error: "fallo" }, { status: 502 });
  }
}

/** Cantidad actual. */
export const GET = () => respond((r) => r.get<number>(KEY));

/** Suma una visita (el cliente la manda una vez por sesión del navegador). */
export const POST = () => respond((r) => r.incr(KEY));
