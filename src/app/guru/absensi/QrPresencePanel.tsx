"use client";

import { useEffect, useRef, useState } from "react";
import { QrCode, RefreshCw, Smartphone } from "lucide-react";

type QrState = {
  payload: string;
  expiresInSeconds: number;
  windowSeconds: number;
};

export default function QrPresencePanel({
  sessionId,
  isOpen,
  deadline,
}: {
  sessionId: string;
  isOpen: boolean;
  deadline: string | null;
}) {
  const [qr, setQr] = useState<QrState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setQr(null);
      setError("Sesi presensi sedang ditutup. Buka sesi untuk menampilkan QR.");
      setLoading(false);
      return;
    }
    if (deadline && Date.now() >= new Date(deadline).getTime()) {
      setQr(null);
      setError("Tenggat presensi sudah lewat. Perpanjang tenggat untuk menampilkan QR.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function load() {
      try {
        const response = await fetch(`/api/attendance/sessions/${sessionId}/qr`, {
          cache: "no-store",
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error ?? "Gagal memuat QR presensi.");
        if (cancelled) return;
        setQr({
          payload: data.payload,
          expiresInSeconds: Number(data.expiresInSeconds) || 15,
          windowSeconds: Number(data.windowSeconds) || 30,
        });
        setError(null);
        setLoading(false);
        timer = setTimeout(
          () => void load(),
          Math.max(1000, (Number(data.expiresInSeconds) || 15) * 1000 + 250),
        );
      } catch (err) {
        if (cancelled) return;
        setQr(null);
        setLoading(false);
        setError(err instanceof Error ? err.message : "Gagal memuat QR presensi.");
      }
    }

    setLoading(true);
    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [sessionId, isOpen, deadline, reloadKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!qr?.payload || !canvas || error) return;
    let cancelled = false;
    void import("qrcode")
      .then(({ default: QRCode }) =>
        QRCode.toCanvas(canvas, qr.payload, {
          width: 216,
          margin: 1,
          errorCorrectionLevel: "M",
          color: { dark: "#0f172a", light: "#ffffff" },
        }),
      )
      .then(() => {
        if (!cancelled) setError(null);
      })
      .catch(() => {
        if (!cancelled) setError("Gagal menggambar QR. Coba muat ulang.");
      });
    return () => {
      cancelled = true;
    };
  }, [qr?.payload, error]);

  return (
    <div className="rounded-2xl bg-[#17324d] p-4 text-white sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2 text-sm font-extrabold">
          <QrCode size={17} /> QR Presensi Siswa
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 ring-1 ring-emerald-300/30">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
          Berganti otomatis
        </span>
      </div>

      {error ? (
        <div className="mt-4 flex flex-col items-start gap-3 rounded-xl bg-white/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-rose-100">{error}</p>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setLoading(true);
              setReloadKey((key) => key + 1);
            }}
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#17324d] hover:bg-blue-50 cursor-pointer"
          >
            <RefreshCw size={14} /> Muat ulang QR
          </button>
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="flex h-[236px] w-[236px] shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-lg">
            {qr ? (
              <canvas ref={canvasRef} width={216} height={216} aria-label="QR presensi siswa" className="h-[216px] w-[216px]" />
            ) : (
              <p className="px-4 text-center text-xs font-semibold text-slate-500">
                {loading ? "Menyiapkan QR..." : "QR belum tersedia."}
              </p>
            )}
          </div>
          <div className="min-w-0 space-y-2 text-xs leading-relaxed text-blue-100/90">
            <p className="inline-flex items-center gap-2 text-sm font-bold text-white">
              <Smartphone size={16} /> Scan dari halaman presensi siswa
            </p>
            <ol className="list-inside list-decimal space-y-1 pl-0.5">
              <li>Siswa membuka menu <strong className="text-white">Presensi Lapangan</strong> dan memilih sesi ini.</li>
              <li>Tekan <strong className="text-white">Mulai Scan QR</strong>, lalu arahkan kamera ke QR di layar ini.</li>
              <li>Presensi tercatat otomatis setelah server memverifikasi QR, kelas, dan tenggat.</li>
            </ol>
            <p className="text-[11px] text-blue-200/80">
              QR berganti setiap {qr?.windowSeconds ?? 30} detik agar tidak bisa difoto lalu dibagikan. Biarkan halaman ini tetap terbuka selama presensi berlangsung.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
