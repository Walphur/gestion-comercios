import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { Button } from "./ui";

type BarcodeDetectorLike = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
};

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

/**
 * Lee QR del carnet gym (`wqg:…`) o un id numérico con la cámara del dispositivo.
 * Solo usa `BarcodeDetector` nativo (Chrome/Edge/Android); sin npm.
 */
export default function GymQrCameraScanner({
  onDetect,
  onClose,
}: {
  onDetect: (raw: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lockRef = useRef(false);
  const [msg, setMsg] = useState("Apuntá al carnet QR del socio…");
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    let cancelled = false;

    async function start() {
      if (typeof window === "undefined" || !window.BarcodeDetector) {
        setUnsupported(true);
        setMsg("Este navegador no lee QR con la cámara. Usá un lector USB o el DNI.");
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setUnsupported(true);
        setMsg("No hay acceso a la cámara. Usá un lector USB o el DNI.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        const detector = new window.BarcodeDetector!({ formats: ["qr_code"] });
        timer = setInterval(() => {
          if (lockRef.current || !videoRef.current) return;
          detector
            .detect(videoRef.current)
            .then((codes) => {
              const raw = codes?.[0]?.rawValue?.trim();
              if (!raw || lockRef.current) return;
              lockRef.current = true;
              setMsg("Código leído…");
              onDetect(raw);
            })
            .catch(() => {});
        }, 350);
      } catch {
        if (!cancelled) {
          setUnsupported(true);
          setMsg("No se pudo abrir la cámara. Usá un lector USB o el DNI.");
        }
      }
    }

    void start();

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [onDetect]);

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-[var(--color-panel-border)] bg-[var(--color-panel)] shadow-[var(--shadow-sm)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--color-panel-border)] px-3 py-2">
        <p className="flex min-w-0 items-center gap-2 text-sm font-medium text-ink">
          <Camera size={16} className="shrink-0 text-ink-muted" aria-hidden />
          <span className="truncate">Cámara · carnet QR</span>
        </p>
        <Button variant="ghost" size="sm" onClick={onClose} aria-label="Cerrar cámara">
          <X size={18} aria-hidden />
          Cerrar
        </Button>
      </div>
      {unsupported ? (
        <p className="px-4 py-6 text-center text-sm text-ink-muted">{msg}</p>
      ) : (
        <div className="relative bg-black">
          <video
            ref={videoRef}
            className="mx-auto max-h-64 w-full object-cover"
            muted
            playsInline
            autoPlay
          />
          <p className="absolute inset-x-0 bottom-0 bg-black/55 px-3 py-2 text-center text-sm text-white">
            {msg}
          </p>
        </div>
      )}
    </div>
  );
}
