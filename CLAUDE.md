@AGENTS.md

# CLAUDE.md — F1 Info

Contexto para seguir este proyecto con Claude Code. Leelo completo antes de tocar código.

## Qué es

Web personal de Fórmula 1 (UI en **español rioplatense**) con:
- La **parrilla actual (2026)**: 11 escuderías, 22 titulares y los pilotos **reserva**.
- Una página por **escudería** con su ficha, sus pilotos, la **línea de tiempo de nombres** que tuvo la estructura (ej. Minardi → Toro Rosso → AlphaTauri → RB/Racing Bulls) y su historial en el campeonato de constructores sumando todas esas eras.
- Una página por **piloto** con su ficha, karting, **trayectoria en otras categorías** (F4, Regional, F3, F2, IndyCar, Le Mans…) e historial en F1 temporada por temporada.

## Stack y comandos

- Next.js **16.4** (App Router, Turbopack), React 19, TypeScript, Tailwind v4, fuentes locales `@fontsource` (Archivo para títulos, Titillium Web para texto; Geist Mono solo en el plano).
- `npm run dev` · `npm run build` · `npm run lint` · `npx tsc --noEmit`
- Si TypeScript se queja de `PageProps<"/ruta">` / `LayoutProps`, correr `npx next typegen` (los tipos de rutas se generan).

### ⚠️ Next.js 16 es distinto a lo que conocés

`next.config.ts` tiene `cacheComponents: true` y `partialPrefetching: true`. Antes de escribir código de rutas/caché, leé la doc incluida en `node_modules/next/dist/docs/` (ver `AGENTS.md`). Puntos que ya nos mordieron:
- La caché se hace con la directiva **`"use cache"`** + **`cacheLife("hours" | "days" ...)`**, no con `revalidate` ni `fetch(..., { next })`.
- **`dynamicParams = false` NO existe** con Cache Components. Para devolver 404 a slugs desconocidos, la page hace `await props.params` y llama a `notFound()` antes de renderizar (ver `src/app/pilotos/[slug]/page.tsx`).
- Los datos no cacheados o que dependen de la request van dentro de `<Suspense>`.

## Estructura

```
src/
  app/
    page.tsx                    # Parrilla + campeonatos en vivo
    escuderias/page.tsx         # Listado
    escuderias/[slug]/page.tsx  # Ficha, linaje, historial constructores
    pilotos/page.tsx            # Titulares y reservas
    pilotos/[slug]/page.tsx     # Ficha, trayectoria, historial F1
    not-found.tsx, layout.tsx, globals.css
  components/ui.tsx             # Section, TeamBadge, DriverRow, Notice, Skeleton, clases th/td
  data/
    types.ts                    # Team, TeamNameEra, Driver, CareerEntry
    teams.ts                    # 11 equipos + linaje (datos curados)
    drivers.ts                  # titulares + reservas + trayectoria (datos curados)
  lib/
    jolpica.ts                  # cliente API ("use cache")
    throttle.ts                 # cola: 300 ms entre requests
```

## Datos: dos fuentes

### 1. Curados a mano (`src/data/`) — lo que ninguna API trae
- **Reservas**, **trayectoria fuera de la F1**, **karting** y **linaje de nombres** de cada escudería.
- Cada `TeamNameEra` tiene `jolpicaId` para cruzar con la API. Un mismo id puede repetirse en varias eras (ej. `renault` en 2002–2011 y 2016–2020; `sauber` en tres eras); el historial filtra por `from`/`to`.
- Cada `Driver` tiene `jolpicaId` (`null` si nunca corrió un GP, ej. O'Ward, Maini).
- Fuentes usadas (nov. 2026): lista de inscriptos FIA 2026, notas de Motorsport Magazine/F1.com/PlanetF1 sobre reservas, tablas "Career summary" de Wikipedia.

### 2. En vivo: API Jolpica-F1 (reemplazo compatible de Ergast)
- Base: `https://api.jolpi.ca/ergast/f1` (sin API key). Límite ~4 req/s y ~500 req/h; por eso `throttle.ts`.
- **Exige `User-Agent` propio**: con el de Node por defecto responde 403.
- Endpoints usados: `/current/driverstandings`, `/current/constructorstandings` y `/current/last/results` (caché 1 h; si fallan, solo unos minutos).
- `/drivers/{id}/driverstandings` y `/constructors/{id}/constructorstandings` **dan 400**: las posiciones requieren temporada. Por eso las temporadas cerradas están en `src/data/history-*.json`, bajadas de `/{año}/...`. Al cerrar 2026 hay que agregarlas ahí.
- La temporada en curso no suma títulos hasta entrar en esos JSON.
- Toda llamada devuelve `null` si falla y la UI muestra un aviso, sin romper.
- El campeonato de constructores arranca en 1958, así que Ferrari 1950–57 no aparece.

## Estado actual

- `build`, `lint` y `tsc` pasan; probado contra la API real el 25/11/2026 (ronda 21).
- Trayectorias de titulares y reservas en `src/data/careers.json` (Wikipedia, 25/11/2026).
- Cada `TeamNameEra` usa `jolpicaIds` (lista), no `jolpicaId`.
- Un slug desconocido muestra la página "no existe" con `noindex`, pero con status 200 (streaming en Next 16).

### Hechos de 2026 ya reflejados
- Cadillac es el 11º equipo (Pérez, Bottas; reserva Zhou, desarrollo Colton Herta). Sauber pasó a llamarse Audi; Audi no tiene reserva oficial.
- Norris usa el #1 (campeón 2025) y Verstappen el #3.
- Ocon no corre desde la ronda 19 (México): lo reemplazaron Hirakawa (19) y Câmara (20 y 21).
- Hadjar se lesionó: Lawson lo reemplazó en Red Bull y Tsunoda subió a Racing Bulls (rondas 12–14). En `drivers.ts` se mantiene la alineación oficial; los reemplazos aparecen solos en el historial que trae la API.

### Funciones sumadas después

- `npm run datos` (`scripts/actualizar.mjs`) genera `src/data/season.json` (calendario y resultados hasta ese día). Las páginas de resultados (`/campeonato`, `/comparar`, `/circuitos` y `/circuitos/[slug]`) usan `getSeason()` de `lib/season.ts`: la instantánea más las carreras corridas después, pedidas a Jolpica 3 h después de la largada (caché de horas, o de minutos mientras falte alguna) y guardadas con `lib/store.ts`. No hace falta redesplegar tras cada GP; correr `npm run datos` de vez en cuando solo achica las consultas. Al cerrar la temporada actualiza `history-*.json`.
- Vuelta más rápida por sesión en la tarjeta de próxima carrera: `lib/openf1.ts` (API OpenF1, sin key). Durante una sesión en vivo OpenF1 bloquea el acceso gratuito; el tiempo aparece al terminar y se reconsulta cada pocos minutos.
- `/en-vivo`: tiempos, sectores, neumáticos, velocidad, mapa, banderas y dirección de carrera de todos los autos con OpenF1 (`lib/live.ts`, `lib/openf1-client.ts`, rutas `app/api/en-vivo/`). Gratis: repetición de sesiones terminadas. Con la suscripción de OpenF1 (9,90 €/mes), definir `OPENF1_USERNAME` y `OPENF1_PASSWORD` y la sesión en curso se ve en vivo. Límite gratuito: 30 consultas/min por IP; la caché de `use cache` es en memoria.
- Lo de sesiones terminadas (mejores vueltas de la tarjeta, lista de sesiones, datos y tramos de `/en-vivo`) se guarda con `lib/store.ts`: en Vercel, en el store Blob privado `formula-one-info` (carpeta `openf1/`, usa `BLOB_READ_WRITE_TOKEN`); sin token, en disco (`.data/openf1/` u `OPENF1_STORE_DIR`, ignorado en git). Durante una sesión en vivo OpenF1 bloquea el acceso gratuito a todo y así se sigue viendo lo anterior. Plan Hobby de Blob: 2.000 escrituras y 10.000 lecturas por mes; la lista de sesiones solo se escribe si cambió.
- Favoritos en `localStorage` (`components/favorite.tsx`). La hora actual solo se lee en el cliente (`components/next-race.tsx`).
- `/campeones`, `/guia`, `/buscar`, fotos de pilotos e imagen social.
- PWA instalable (rama `pwa`): `app/manifest.ts` (nombre `siteName` de `data/site.ts`, sin "F1"; íconos en `app/icono/[size]`, con uno maskable; atajos), service worker propio `public/sw.js` (lo registra `components/sw-register.tsx` solo en producción): estáticos de `/_next/static` guardados, páginas de la red con copia para verlas sin conexión, `/offline.html` si no hay copia, `/api` sin tocar. Al cambiar `sw.js`, subir su `VERSION`. Política de privacidad en `/privacidad` (actualizarla si se guarda o envía algo nuevo). Para Google Play falta: logo sin "F1", app TWA con PWABuilder y `/.well-known/assetlinks.json`.
- `/monoplaza`: datos en `data/car.ts`, plano técnico en SVG (unidades en mm) en `components/blueprint.tsx`.
- Estilo inspirado en F1.com: rojo `race`, franja de próxima carrera (`race-strip.tsx`), tarjetas `.team-grad`. No usar su logo, tipografía ni fotos.
- En la UI se dice "piloto reserva", nunca "banco".

## Pendientes (por prioridad)

1. Karting de Browning y Maini (sin datos).
2. Logos e imágenes con licencia propia o libre (no copiar assets de F1.com).
3. Pasar `src/data` a una base de datos con panel de admin.

## Convenciones

- Textos de la UI en español; posiciones como `1º`, `NC`; fechas `dd/mm/aaaa`.
- Slugs en kebab-case (`franco-colapinto`, `racing-bulls`); los ids de Jolpica se guardan aparte.
- Si cambian datos del mundo real (fichajes, reservas, nombres), **buscalos en la web y citá la fuente en el commit**: no inventes datos.
- Sé respetuoso con Jolpica: no agregues llamadas en loops sin pasar por `throttled()` y `"use cache"`.
