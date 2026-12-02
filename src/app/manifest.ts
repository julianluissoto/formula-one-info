import type { MetadataRoute } from "next";
import { siteDescription, siteName } from "@/data/site";

const shortcut = (name: string, url: string) => ({ name, url, icons: [{ src: "/icono/192", sizes: "192x192", type: "image/png" }] });

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: siteName,
    short_name: siteName,
    description: siteDescription,
    lang: "es-AR",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#15151e",
    theme_color: "#15151e",
    categories: ["sports", "news"],
    icons: [
      { src: "/icono/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icono/512", sizes: "512x512", type: "image/png", purpose: "any" },
      // Con margen extra: Android lo recorta en círculo, gota o cuadrado redondeado.
      { src: "/icono/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [shortcut("En vivo", "/en-vivo"), shortcut("Campeonato", "/campeonato"), shortcut("Circuitos", "/circuitos"), shortcut("Pilotos", "/pilotos")],
  };
}
