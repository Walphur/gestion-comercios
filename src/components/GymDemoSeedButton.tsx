import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "./ui";
import { seedGymDemo } from "../db/gymDemo";
import { showFlash, showUserError } from "../lib/notice";

interface Props {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
  onSeeded?: () => void;
  className?: string;
}

/** Botón para cargar socios, planes, membresías y clases de demostración. */
export default function GymDemoSeedButton({
  variant = "secondary",
  size = "md",
  onSeeded,
  className,
}: Props) {
  const [busy, setBusy] = useState(false);

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const r = await seedGymDemo();
          if (r.already) {
            showFlash({ message: "Ya tenés los ejemplos del gimnasio cargados" });
          } else {
            showFlash({
              message: `Ejemplos listos: ${r.socios} socios, ${r.plans} planes, ${r.sessions} clases`,
            });
          }
          onSeeded?.();
        } catch (e) {
          showUserError(e);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Sparkles size={size === "sm" ? 16 : 18} aria-hidden />
      Cargar ejemplos del gimnasio
    </Button>
  );
}
