import { ImageResponse } from "next/og";

// Íconos de la app instalada. "maskable" deja el dibujo dentro de la zona segura
// (el círculo central del 80%), porque Android recorta el ícono según el dispositivo.
export const generateStaticParams = () => [{ size: "192" }, { size: "512" }, { size: "maskable" }];

export async function GET(_: Request, ctx: RouteContext<"/icono/[size]">) {
  const size = (await ctx.params).size;
  const n = size === "192" ? 192 : 512;
  const scale = size === "maskable" ? 0.55 : 0.75;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#15151e" }}>
      <svg width={n * scale} height={n * scale} viewBox="0 0 100 100" fill="none" strokeLinecap="round">
        <path d="M50 88C34 70 64 62 50 42" stroke="#3a3a48" strokeWidth="20" />
        <path d="M50 88C34 70 64 62 50 42" stroke="#f1f2f4" strokeWidth="11" />
        <circle cx="50" cy="15" r="10" fill="#e10600" />
      </svg>
    </div>,
    { width: n, height: n },
  );
}
