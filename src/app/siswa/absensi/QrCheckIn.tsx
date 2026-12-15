"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, QrCode } from "lucide-react";
import { PrimaryButton } from "@/components/ui";
import { parseQrPayload } from "@/lib/attendance-shared";

type ScanStatus = "idle" | "starting" | "scanning" | "submitting";

export default function QrCheckIn({
  sessionId,
  onSuccess,
}: {
  sessionId: string;
  onSuccess: (result: { message: string; status: string }) => void;
}) {
  const [status, setStatus] = useState<ScanStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const activeRef = useRef(true);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  function stopScan() {
    if (frameRef.current != null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  async function submitToken(token: string) {
    setStatus("submitting");
    setError(null);
    try {
      const response = await fetch("/api/attendance/check-in-qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, token }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(result?.error ?? "Presensi QR gagal. Coba scan ulang.");
      }
      if (!activeRef.current) return;
      onSuccessRef.current({
        message: result?.message ?? "Presensi QR berhasil! Status kamu: HADIR",
        status: result?.attendance?.status ?? "HADIR",
      });
    } catch (err) {
      if (!activeRef.current) return;
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Presensi QR gagal. Coba scan ulang.");
    }
  }

  async function handleDecoded(data: string) {
    stopScan();
    const parsed = parseQrPayload(data);
    if (!parsed) {
      setStatus("idle");
      setError("QR tidak dikenali. Pastikan yang dipindai adalah QR presensi dari guru.");
      return;
    }
    if (parsed.sessionId !== sessionId) {
      setStatus("idle");
      setError("QR ini untuk sesi presensi lain. Pilih sesi yang sesuai di daftar, lalu scan ulang.");
      return;
    }
    await submitToken(parsed.token);
  }

  async function startScan() {
    if (status === "starting" || status === "scanning" || status === "submitting") return;
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Browser ini tidak mendukung akses kamera untuk scan QR. Gunakan browser lain atau minta bantuan guru.");
      return;
    }
    setStatus("starting");
    try {
      stopScan();
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 960 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      if (!activeRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        video.muted = true;
        await video.play().catch(() => undefined);
      }
      const jsQR = (await import("jsqr")).default;
      if (!activeRef.current) {
        stopScan();
        return;
      }
      setStatus("scanning");

      const scanFrame = () => {
        if (!activeRef.current || streamRef.current !== stream) return;
        const videoEl = videoRef.current;
        const canvas = canvasRef.current;
        if (videoEl && canvas && videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
          const width = Math.min(480, videoEl.videoWidth);
          const height = Math.max(1, Math.round((videoEl.videoHeight / videoEl.videoWidth) * width));
          canvas.width = width;
          canvas.height = height;
          const context = canvas.getContext("2d", { willReadFrequently: true });
          if (context) {
            context.drawImage(videoEl, 0, 0, width, height);
            const image = context.getImageData(0, 0, width, height);
            const code = jsQR(image.data, image.width, image.height, {
              inversionAttempts: "dontInvert",
            });
            if (code?.data) {
              void handleDecoded(code.data);
              return;
            }
          }
        }
        frameRef.current = requestAnimationFrame(scanFrame);
      };
      frameRef.current = requestAnimationFrame(scanFrame);
    } catch {
      stopScan();
      if (!activeRef.current) return;
      setStatus("idle");
      setError("Kamera tidak dapat diakses. Berikan izin kamera pada browser lalu coba lagi.");
    }
  }

  function cancelScan() {
    stopScan();
    setStatus("idle");
  }

  const showOverlay = status === "idle" || status === "starting" || status === "submitting";

  return (
    <div className="mt-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-900">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover ${status === "scanning" ? "opacity-100" : "opacity-0"}`}
        />
        {status === "scanning" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-40 w-40 rounded-2xl border-2 border-white/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.35)] sm:h-48 sm:w-48" />
          </div>
        )}
        {showOverlay && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-900 p-4 text-center text-white">
            <QrCode size={34} className="text-blue-200" aria-hidden="true" />
            <p className="text-sm font-semibold">
              {status === "starting"
                ? "Membuka kamera..."
                : status === "submitting"
                ? "Memverifikasi QR..."
                : "Arahkan kamera ke QR presensi di layar guru."}
            </p>
            {status === "idle" && (
              <p className="max-w-sm text-xs leading-relaxed text-slate-300">
                QR berganti otomatis setiap 30 detik. Tekan tombol di bawah untuk mulai memindai.
              </p>
            )}
          </div>
        )}
      </div>
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        {status === "scanning" ? (
          <>
            <p className="text-sm font-semibold text-blue-700">Arahkan kamera tepat ke QR di layar guru...</p>
            <button
              type="button"
              onClick={cancelScan}
              className="min-h-10 rounded-xl bg-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-300 cursor-pointer"
            >
              Batalkan Scan
            </button>
          </>
        ) : status === "idle" ? (
          <PrimaryButton icon={QrCode} onClick={startScan}>
            {error ? "Scan Ulang QR" : "Mulai Scan QR"}
          </PrimaryButton>
        ) : (
          <p className="text-sm font-semibold text-blue-700">
            {status === "starting" ? "Menyiapkan kamera..." : "Memeriksa QR dan mengirim presensi..."}
          </p>
        )}
      </div>

      {error && (
        <div role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">
          <AlertTriangle size={17} className="mt-0.5 shrink-0" />
          <span className="font-semibold">{error}</span>
        </div>
      )}
    </div>
  );
}
