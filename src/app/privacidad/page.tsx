import type { Metadata } from "next";
import { Section } from "@/components/ui";
import { author, siteName } from "@/data/site";

export const metadata: Metadata = { title: "Privacidad" };

// Describe lo que hace el código hoy: si se suma algo que guarde o envíe datos, actualizar esta página.
export default function Page() {
  return (
    <>
      <h1>Privacidad</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">{siteName} es un sitio personal y gratuito. No tiene cuentas de usuario, publicidad ni cookies de seguimiento.</p>

      <Section title="Qué se guarda en tu dispositivo">
        <ul className="max-w-3xl list-disc space-y-2 pl-5">
          <li><b>Favoritos</b> y las <b>secciones que plegaste</b>: se guardan en el almacenamiento local del navegador (localStorage) y nunca salen de tu dispositivo.</li>
          <li><b>Contador de visitas</b>: se guarda la fecha de tu última visita en el navegador, para contarte una sola vez por día.</li>
          <li><b>Páginas sin conexión</b>: si instalás la app o la usás seguido, el navegador guarda una copia de las páginas que visitaste para poder abrirlas sin internet.</li>
        </ul>
        <p className="mt-4 max-w-3xl text-muted">Podés borrar todo esto desde la configuración del navegador (datos del sitio) o desinstalando la app.</p>
      </Section>

      <Section title="Qué se envía al servidor">
        <ul className="max-w-3xl list-disc space-y-2 pl-5">
          <li>El contador de visitas solo suma 1 a un número total. No se guarda tu IP, ni quién sos, ni qué páginas viste.</li>
          <li>El sitio está alojado en Vercel, que como cualquier servidor registra datos técnicos de cada pedido (por ejemplo, la dirección IP) en sus registros de funcionamiento, según su propia política de privacidad.</li>
          <li>Los resultados y tiempos se piden desde el servidor a Jolpica-F1 y OpenF1: tu navegador no se conecta con esos servicios.</li>
        </ul>
      </Section>

      <Section title="Contacto">
        <p className="max-w-3xl">Por cualquier consulta, escribile a {author.name} por <a className="underline" href={author.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>.</p>
      </Section>
    </>
  );
}
