import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put } from "@vercel/blob";

// Guardado persistente de los datos de OpenF1 que ya no cambian (sesiones terminadas).
// Durante una sesión en vivo OpenF1 bloquea el acceso gratuito a todo, así que lo
// que ya se bajó se sirve desde acá. La caché de "use cache" es en memoria y se
// pierde al reiniciar; esto no.
// - Con BLOB_READ_WRITE_TOKEN (Vercel, store Blob privado): en Vercel Blob, carpeta openf1/.
// - Sin token (local o servidor propio): en disco, OPENF1_STORE_DIR o .data/openf1.

const inBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const DIR = process.env.OPENF1_STORE_DIR || path.join(process.cwd(), ".data", "openf1");

const safe = (name: string) => `${name.replace(/[^\w.-]/g, "_")}.json`;
const file = (name: string) => path.join(DIR, safe(name));
const blobPath = (name: string) => `openf1/${safe(name)}`;

/** Lo guardado con ese nombre, o undefined si no hay. */
export async function readStored<T>(name: string): Promise<T | undefined> {
  try {
    if (inBlob()) {
      const r = await get(blobPath(name), { access: "private", useCache: false });
      if (!r || r.statusCode !== 200) return undefined;
      return JSON.parse(await new Response(r.stream).text()) as T;
    }
    return JSON.parse(await readFile(file(name), "utf8")) as T;
  } catch (e) {
    if (inBlob()) console.error(`No se pudo leer ${name}:`, e instanceof Error ? e.message : e);
    return undefined;
  }
}

/** Guarda sin romper si falla (solo se pierde el respaldo). */
export async function writeStored(name: string, value: unknown) {
  try {
    const body = JSON.stringify(value);
    if (inBlob()) {
      await put(blobPath(name), body, { access: "private", contentType: "application/json", allowOverwrite: true, addRandomSuffix: false });
      return;
    }
    await mkdir(DIR, { recursive: true });
    const target = file(name);
    const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(tmp, body);
    await rename(tmp, target);
  } catch (e) {
    console.error(`No se pudo guardar ${name}:`, e instanceof Error ? e.message : e);
  }
}

/** Como writeStored, pero solo si cambió (en Blob cada escritura cuenta para el límite). */
export async function writeStoredIfChanged(name: string, value: unknown) {
  const body = JSON.stringify(value);
  if (!last.has(name)) last.set(name, JSON.stringify(await readStored<unknown>(name)));
  if (last.get(name) === body) return;
  await writeStored(name, value);
  last.set(name, body);
}
/** Último contenido conocido por nombre, para no leer el store en cada comparación. */
const last = new Map<string, string>();
