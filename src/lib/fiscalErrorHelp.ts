export interface FiscalErrorInfo {
  code: string | null;
  title: string;
  summary: string;
  hint: string;
  detail: string;
}

const KNOWN_CODES: Record<string, { title: string; summary: string; hint: string }> = {
  "10246": {
    title: "Falta condición de IVA del cliente",
    summary: "ARCA exige indicar la condición frente al IVA del comprador en cada factura.",
    hint: "Actualizá la app a la última versión. Si sigue fallando, contactá soporte con el código 10246.",
  },
  "10016": {
    title: "Número de comprobante incorrecto",
    summary: "ARCA espera el número siguiente al último comprobante autorizado.",
    hint: "Revisá en Administración el último comprobante autorizado. Si el error persiste, avisá a soporte.",
  },
  "10048": {
    title: "El total no cierra",
    summary: "El importe total de la factura no coincide con la suma de netos, IVA y tributos.",
    hint: "Revisá los importes de la venta y reintentá. Si sigue fallando, copiá el reporte para soporte.",
  },
  "10013": {
    title: "Falta el CUIT del cliente",
    summary: "En facturas A, ARCA pide el CUIT del comprador.",
    hint: "Cargá el cliente con CUIT y volvé a emitir. Si es consumidor final, usá factura B o C según tu condición.",
  },
  "10005": {
    title: "Punto de venta no habilitado",
    summary: "Ese punto de venta no está dado de alta en ARCA para facturar por sistema.",
    hint: "En ARCA, Administración de puntos de venta, creá o usá uno del tipo Factura Electrónica - Web Services. Después poné ese número en Administración → ARCA.",
  },
  "11000": {
    title: "Punto de venta inválido",
    summary: "El número de punto de venta tiene que estar entre 1 y 99998.",
    hint: "Revisá el punto de venta en Administración → ARCA.",
  },
  "11001": {
    title: "Tipo de factura no habilitado",
    summary: "Ese tipo de comprobante no está habilitado en el servicio de ARCA.",
    hint: "Revisá en Administración → ARCA la condición frente al IVA y el tipo de factura.",
  },
  "11002": {
    title: "Punto de venta no habilitado",
    summary: "El punto de venta configurado no está habilitado en ARCA para facturar por sistema.",
    hint: "En ARCA, Administración de puntos de venta y domicilios, el punto tiene que ser del tipo Factura Electrónica - Web Services (Monotributo o RECE). Si el 0015 es de otro tipo, creá uno nuevo, poné ese número en Administración → ARCA y reintentá.",
  },
  "600": {
    title: "Validación de datos",
    summary: "Algún dato del comprobante no cumple las reglas de ARCA.",
    hint: "Revisá el detalle abajo. Corregí la venta o la configuración y usá «Reintentar fallidas».",
  },
};

function stripPrefixes(raw: string): string {
  return raw
    .replace(/^respuesta de ARCA inválida o incompleta:\s*/i, "")
    .replace(/^ARCA rechazó el comprobante:\s*/i, "")
    .replace(/^ARCA rechazó la autenticación:\s*/i, "")
    .trim();
}

export function parseFiscalError(raw: string): FiscalErrorInfo {
  const detail = stripPrefixes(raw);
  const codeMatch = detail.match(/\[(\d+)\]/);
  const code = codeMatch?.[1] ?? null;

  if (code && KNOWN_CODES[code]) {
    const known = KNOWN_CODES[code];
    if (code === "600" && /validaciondetoken|validaci[oó]n de token/i.test(detail)) {
      return {
        code,
        title: "Problema de acceso a ARCA",
        summary: "ARCA no aceptó el ticket de acceso de esta sesión.",
        hint: "En Administración → ARCA tocá «Renovar token» y reintentá. Si sigue fallando, revisá el certificado.",
        detail,
      };
    }
    return { code, title: known.title, summary: known.summary, hint: known.hint, detail };
  }

  // Un código numérico de ARCA ya identifica el rechazo: no lo reescribimos
  // como falla de certificado solo porque el mensaje interno diga «autenticación».
  if (code) {
    return {
      code,
      title: `Error ARCA ${code}`,
      summary: "ARCA rechazó o no pudo procesar el comprobante.",
      hint: "Copiá el reporte de abajo y enviáselo a soporte o a quien administre ARCA en tu comercio.",
      detail: detail || raw,
    };
  }

  const lower = raw.toLowerCase();

  if (lower.includes("no está configurado") || lower.includes("certificado")) {
    return {
      code,
      title: "Falta configurar ARCA",
      summary: "La facturación electrónica no está lista en este equipo.",
      hint: "Un administrador debe completar CUIT, punto de venta y certificado en Administración → ARCA.",
      detail,
    };
  }

  if (lower.includes("no se pudo contactar") || lower.includes("red") || lower.includes("timeout")) {
    return {
      code,
      title: "Sin conexión con ARCA",
      summary: "No se pudo enviar la factura por un problema de internet o del servidor de ARCA.",
      hint: "Verificá la conexión a internet y reintentá en unos minutos con «Reintentar fallidas».",
      detail,
    };
  }

  if (lower.includes("autenticación") || lower.includes("ticket de acceso") || lower.includes("token")) {
    return {
      code,
      title: "Problema de acceso a ARCA",
      summary: "El certificado o la sesión con ARCA no es válida.",
      hint: "Revisá el certificado en Administración → ARCA. Si venció, generá uno nuevo en AFIP.",
      detail,
    };
  }

  if (lower.includes("clave privada") || lower.includes("certificado x.509")) {
    return {
      code,
      title: "Certificado inválido",
      summary: "El certificado o la clave privada no se pudieron leer.",
      hint: "Volvé a cargar el certificado (.crt) y la clave (.key) en Administración → ARCA.",
      detail,
    };
  }

  return {
    code,
    title: code ? `Error ARCA ${code}` : "No se pudo emitir la factura",
    summary: "ARCA rechazó o no pudo procesar el comprobante.",
    hint: "Copiá el reporte de abajo y enviáselo a soporte o a quien administre ARCA en tu comercio.",
    detail: detail || raw,
  };
}

export function buildFiscalErrorReport(opts: {
  saleId: number;
  raw: string;
  appVersion?: string;
}): string {
  const info = parseFiscalError(opts.raw);
  const lines = [
    "--- Error de facturación ---",
    `Venta: #${opts.saleId}`,
    info.code ? `Código ARCA: ${info.code}` : null,
    `Problema: ${info.title}`,
    `Qué significa: ${info.summary}`,
    `Qué hacer: ${info.hint}`,
    "",
    "Detalle técnico:",
    info.detail,
    opts.appVersion ? `\nApp: Walqo ${opts.appVersion}` : null,
  ].filter(Boolean);
  return lines.join("\n");
}
