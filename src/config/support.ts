/** Contacto oficial Waltech — soporte, ventas y catálogo. */
export const SUPPORT_WHATSAPP = "5492664580915";

export const SUPPORT_WHATSAPP_DISPLAY = "+54 9 266 458-0915";

/** Grupo de comerciantes — precios, tips y novedades (Argentina). */
export const COMMUNITY_WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/Bk6pxaPf88i6935zS9aP9u";

export const COMMUNITY_WHATSAPP_GROUP_LABEL = "Grupo comerciantes AR";

/** Página pública de descarga (walqo.pro, GitHub Pages desde docs/). */
export const DOWNLOAD_PAGE_URL = "https://walqo.pro/";

/** Páginas legales publicadas en walqo.pro/legal/*.html */
export const LEGAL_BASE_URL = "https://walqo.pro/legal";

export const SUPPORT_URL = `${LEGAL_BASE_URL}/soporte.html`;
export const HELP_CENTER_URL = `${LEGAL_BASE_URL}/ayuda.html`;
export const PRIVACY_POLICY_URL = `${LEGAL_BASE_URL}/privacidad.html`;
export const TERMS_URL = `${LEGAL_BASE_URL}/terminos.html`;
export const COOKIES_URL = `${LEGAL_BASE_URL}/cookies.html`;

/** Herramientas web (GitHub Pages, carpeta docs/tools). */
export const TOOLS_BASE_URL = "https://walphur.github.io/gestion-comercios/tools";

/** Lectura de factura con IA → descarga CSV para importar en la app. */
export const FACTURA_IA_URL = `${TOOLS_BASE_URL}/factura-ia/`;

export function supportWhatsAppMessage(topic = "soporte"): string {
  return `Hola! Necesito ayuda con Walqo (${topic}). Mi versión: [pegá la versión de la app].`;
}
