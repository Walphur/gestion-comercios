/**
 * Código corto de acceso para consultar la historia clínica del vehículo en walqo.pro/taller.
 * Alfabeto sin caracteres confusos (sin 0/O, 1/I/L): 31 símbolos, 8 caracteres (~8.5e11 combinaciones).
 */
export const SHARE_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const SHARE_CODE_LENGTH = 8;

const SHARE_CODE_REGEX = /^[A-HJ-KM-NP-Z2-9]{8}$/;

export function normalizeShareCode(raw: string | null | undefined): string {
  return (raw ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidShareCode(raw: string | null | undefined): boolean {
  return SHARE_CODE_REGEX.test(normalizeShareCode(raw));
}

export function generateVehicleShareCode(length = SHARE_CODE_LENGTH): string {
  const alphabet = SHARE_CODE_ALPHABET;
  const maxByte = Math.floor(256 / alphabet.length) * alphabet.length; // 248 (sin sesgo)
  let out = "";
  const buf = new Uint8Array(length * 2);
  while (out.length < length) {
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && out.length < length; i += 1) {
      const b = buf[i];
      if (b < maxByte) {
        out += alphabet[b % alphabet.length];
      }
    }
  }
  return out;
}
