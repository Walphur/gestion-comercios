/** Medios y opciones de cobro que cada comercio activa desde Configuración. */

export const SANLUISENA_METHOD = "sanluisena";
export const SANLUISENA_ENABLED_SETTING = "sanluisena_enabled";

export const TRANSFER_METHOD = "transferencia";
export const TRANSFER_ACCOUNT_SETTING = "transfer_account_choice";

export function isTransferMethod(method: string | null | undefined): boolean {
  return (method ?? "").trim().toLowerCase() === TRANSFER_METHOD;
}

/** Cuenta elegida para una transferencia; en otros medios no se guarda. */
export function transferAccountFor(
  method: string | null | undefined,
  accountId: number | null | undefined,
): number | null {
  if (!isTransferMethod(method)) return null;
  const id = Number(accountId);
  return Number.isInteger(id) && id > 0 ? id : null;
}
