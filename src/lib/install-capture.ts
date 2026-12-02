// Script en línea (lo pone el layout antes del contenido): atrapa el aviso de instalación
// aunque llegue antes de que React active el header. Lo usa components/install-button.tsx.
export const installCapture = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__instalar=e;dispatchEvent(new Event("instalable"))});addEventListener("appinstalled",function(){window.__instalar=null;dispatchEvent(new Event("instalable"))});`;
