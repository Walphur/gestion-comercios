/**
 * Portal público del taller (walqo.pro/taller) desde WalQo Web:
 * la web arma el snapshot técnico y lo sube a license-api con su propia licencia
 * (sin sincronización con Desktop).
 */
import { currentEnv } from "./context";
import { storedLicenseKey } from "./license";
import { licenseFetch } from "./licenseApi";

type Args = Record<string, unknown>;

export const WORKSHOP_PORTAL_COMMANDS: Record<string, (args: Args) => Promise<unknown>> = {
  async workshop_portal_push(args) {
    const licenseKey = storedLicenseKey();
    if (!licenseKey) {
      throw new Error("Entrá con tu cuenta de WalQo para publicar el historial del taller.");
    }
    await licenseFetch(
      currentEnv(),
      "/v1/workshop-portal/push",
      { snapshot: args.snapshot, license_key: licenseKey },
      true,
    );
    return null;
  },
};
