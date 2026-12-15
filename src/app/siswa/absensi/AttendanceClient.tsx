"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Crosshair,
  Info,
  MapPin,
  QrCode,
  Send,
  Timer,
} from "lucide-react";
import { DoubleBezel, PrimaryButton, statusBadgeTone, Badge } from "@/components/ui";
import { uploadPrivateMedia } from "@/lib/upload-media";
import { distanceMeters, FIELD_LAT, FIELD_LNG, FIELD_RADIUS } from "@/lib/school";
import type { AttendanceMode } from "@/lib/attendance-shared";
import QrCheckIn from "./QrCheckIn";

type SessionDTO = {
  id: string;
  title: string;
  kelas: string;
  isOpen: boolean;
  date: string;
  deadline: string | null;
  mode: AttendanceMode;
  locationName: string | null;
  targetLat: number | null;
  targetLng: number | null;
  maxRadiusMeters: number;
  already: { status: string; id: string } | null;
};

type GpsStatus = "idle" | "locating" | "ready" | "submitting";

function formatRemaining(totalSeconds: number): string {
  const seconds = Math.max(0, totalSeconds);
  if (seconds >= 3600) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours} jam ${minutes} menit`;
  }
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function AttendanceClient({ sessions }: { sessions: SessionDTO[] }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [sessionId, setSessionId] = useState(sessions[0]?.id ?? "");
  const [coords, setCoords] = useState<{ lat: number; lng: number; dist: number } | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [nowTs, setNowTs] = useState(0);
  const [doneSessions, setDoneSessions] = useState<Record<string, { status: string; message: string }>>({});

  const active = sessions.find((session) => session.id === sessionId) ?? sessions[0];

  useEffect(() => {
    setNowTs(Date.now());
    const timer = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const deadlineMs = active?.deadline ? new Date(active.deadline).getTime() : null;
  const expired = Boolean(nowTs > 0 && deadlineMs != null && nowTs >= deadlineMs);
  const remainingSeconds = deadlineMs != null && nowTs > 0 ? Math.max(0, Math.ceil((deadlineMs - nowTs) / 1000)) : null;
  const doneInfo = active ? doneSessions[active.id] : undefined;
  const already = active?.already ?? (doneInfo ? { status: doneInfo.status, id: "local" } : null);
  const isOpen = Boolean(active?.isOpen);
  const canSubmit = isOpen && !expired && !already;

  const targetLat = active?.targetLat != null && Number.isFinite(active.targetLat) ? active.targetLat : FIELD_LAT;
  const targetLng = active?.targetLng != null && Number.isFinite(active.targetLng) ? active.targetLng : FIELD_LNG;
  const maxRadius =
    active && Number.isFinite(active.maxRadiusMeters) && active.maxRadiusMeters > 0
      ? active.maxRadiusMeters
      : FIELD_RADIUS;
  const locationLabel = active?.locationName ?? "lokasi kegiatan";

  function releaseGpsCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  function resetGpsForm() {
    releaseGpsCamera();
    setCameraActive(false);
    setCoords(null);
    setPhoto(null);
    setGpsStatus("idle");
    setError(null);
  }

  function selectSession(nextId: string) {
    if (nextId === active?.id) return;
    releaseGpsCamera();
    resetGpsForm();
    setSessionId(nextId);
  }

  function markDone(targetSessionId: string, status: string, message: string) {
    releaseGpsCamera();
    setCameraActive(false);
    setDoneSessions((current) => ({
      ...current,
      [targetSessionId]: { status, message },
    }));
  }

  async function locate() {
    setError(null);
    if (!navigator.geolocation) {
      setError("Perangkatmu tidak mendukung pengambilan lokasi.");
      return;
    }
    setGpsStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const dist = Math.round(
          distanceMeters(position.coords.latitude, position.coords.longitude, targetLat, targetLng),
        );
        setCoords({ lat: position.coords.latitude, lng: position.coords.longitude, dist });
        setGpsStatus("ready");
      },
      (err) => {
        setError("Gagal mengambil lokasi: " + err.message);
        setGpsStatus((current) => (current === "locating" ? "idle" : current));
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function startCamera() {
    setError(null);
    try {
      releaseGpsCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setError("Kamera tidak dapat diakses. Berikan izin kamera pada browser.");
    }
  }

  function capture() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const width = 720;
    const height = Math.round((video.videoHeight / video.videoWidth) * width) || 540;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return;
    // mirror agar seperti selfie
    context.translate(width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, width, height);
    const data = canvas.toDataURL("image/jpeg", 0.7);
    setPhoto(data);
    releaseGpsCamera();
    setCameraActive(false);
  }

  function retakePhoto() {
    releaseGpsCamera();
    setPhoto(null);
    setCameraActive(false);
    setError(null);
  }

  async function submit() {
    if (!active) return;
    if (!coords || !photo) {
      setError("Lengkapi lokasi dan foto selfie terlebih dahulu.");
      return;
    }
    if (!canSubmit) {
      setError("Sesi ini sudah tidak menerima presensi.");
      return;
    }
    if (!Number.isFinite(coords.dist) || coords.dist > maxRadius) {
      setError(`Lokasi kamu di luar radius. Maksimal ${Math.round(maxRadius)} m dari titik lokasi.`);
      return;
    }
    setError(null);
    setGpsStatus("submitting");
    const submittingSessionId = active.id;
    try {
      const photoBlob = await fetch(photo).then((response) => response.blob());
      const photoFile = new File([photoBlob], "attendance-selfie.jpg", {
        type: "image/jpeg",
      });
      const storagePath = await uploadPrivateMedia(photoFile, {
        purpose: "attendance",
        sessionId: submittingSessionId,
      });
      const res = await fetch("/api/attendance/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: submittingSessionId,
          userLat: coords.lat,
          userLng: coords.lng,
          storagePath,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const message = [data?.error, data?.detail].filter(Boolean).join(" ") || "Check-in gagal.";
        throw new Error(message);
      }
      markDone(submittingSessionId, data?.attendance?.status ?? "HADIR", data?.message ?? "Presensi berhasil!");
      setGpsStatus("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Koneksi bermasalah. Coba lagi.");
      setGpsStatus(coords ? "ready" : "idle");
    }
  }

  function optionLabel(session: SessionDTO): string {
    const finished = Boolean(session.already || doneSessions[session.id]);
    const past = Boolean(nowTs > 0 && session.deadline && new Date(session.deadline).getTime() <= nowTs);
    const state = finished
      ? "Sudah presensi"
      : !session.isOpen
      ? "Tertutup"
      : past
      ? "Tenggat lewat"
      : "Terbuka";
    return `${session.title} (${session.mode === "QR" ? "QR" : "GPS + Selfie"}, ${state})`;
  }

  return (
    <div className="space-y-4">
      {sessions.length === 0 && (
        <DoubleBezel>
          <p className="text-sm text-slate-500">
            Guru belum membuka sesi absensi untuk kelasmu.
          </p>
        </DoubleBezel>
      )}

      {sessions.length > 0 && (
        <DoubleBezel>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-extrabold tracking-tight">Pilih Sesi Absensi</h2>
            <select
              value={active?.id ?? ""}
              onChange={(event) => selectSession(event.target.value)}
              className="max-w-full rounded-xl bg-slate-50 px-3 py-2 text-sm outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500"
            >
              {sessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {optionLabel(session)}
                </option>
              ))}
            </select>
          </div>
        </DoubleBezel>
      )}

      {active && (
        <DoubleBezel>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-semibold ring-1 ${
                isOpen
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-rose-50 text-rose-700 ring-rose-200"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${isOpen ? "bg-emerald-500" : "bg-rose-500"}`} />
              {isOpen ? "Sesi Terbuka" : "Sesi Ditutup"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-[12px] font-semibold text-blue-700 ring-1 ring-blue-200">
              {active.mode === "QR" ? <QrCode size={13} /> : <Camera size={13} />}
              {active.mode === "QR" ? "QR Code" : "Koordinat + Selfie"}
            </span>
            {active.deadline && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-bold ring-1 ${
                  expired
                    ? "bg-rose-50 text-rose-700 ring-rose-200"
                    : remainingSeconds != null && remainingSeconds < 300
                    ? "bg-amber-50 text-amber-700 ring-amber-200"
                    : "bg-slate-50 text-slate-700 ring-slate-200"
                }`}
              >
                <Timer size={13} />
                {nowTs === 0
                  ? "Tenggat aktif"
                  : expired
                  ? "Tenggat lewat"
                  : `Sisa waktu ${formatRemaining(remainingSeconds ?? 0)}`}
              </span>
            )}
          </div>

          <h2 className="mt-4 text-lg font-extrabold tracking-tight text-slate-900">{active.title}</h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={13} />
              {locationLabel}
            </span>
            {nowTs > 0 && active.deadline && (
              <span className="inline-flex items-center gap-1.5">
                <Clock size={13} />
                Tenggat{" "}
                {new Date(active.deadline).toLocaleString("id-ID", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            )}
          </p>

          {already ? (
            <div className="mt-4 flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
              <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-emerald-600" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-emerald-800">Presensi sudah tercatat</p>
                  <Badge tone={statusBadgeTone(already.status)}>{already.status}</Badge>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-emerald-700">
                  {doneInfo?.message ?? "Kamu sudah melakukan presensi pada sesi ini. Tidak perlu mengirim ulang."}
                </p>
              </div>
            </div>
          ) : !isOpen ? (
            <div className="mt-4 flex items-start gap-3 rounded-2xl bg-slate-100 p-4 text-slate-700 ring-1 ring-slate-200">
              <Info size={20} className="mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold">Sesi presensi sedang ditutup</p>
                <p className="mt-0.5 text-sm text-slate-600">
                  Guru belum membuka atau sudah menutup sesi ini. Coba lagi setelah guru membuka sesi.
                </p>
              </div>
            </div>
          ) : expired ? (
            <div className="mt-4 flex items-start gap-3 rounded-2xl bg-rose-50 p-4 text-rose-800 ring-1 ring-rose-200">
              <AlertTriangle size={20} className="mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold">Tenggat presensi sudah lewat</p>
                <p className="mt-0.5 text-sm text-rose-700">
                  Presensi untuk sesi ini sudah ditutup karena melewati batas waktu. Hubungi guru bila perlu perpanjangan tenggat.
                </p>
              </div>
            </div>
          ) : active.mode === "QR" ? (
            <>
              <h3 className="mt-5 text-base font-extrabold tracking-tight text-slate-900">Scan QR Presensi</h3>
              <ol className="mt-2 list-inside list-decimal space-y-0.5 text-[13px] text-slate-500">
                <li>Minta guru menampilkan QR presensi di layar.</li>
                <li>Tekan tombol scan, izinkan kamera, lalu arahkan kamera ke QR.</li>
                <li>Presensi tercatat otomatis setelah server memverifikasi QR dan tenggat.</li>
              </ol>
              <QrCheckIn
                key={active.id}
                sessionId={active.id}
                onSuccess={({ message, status }) => markDone(active.id, status, message)}
              />
            </>
          ) : (
            <>
              <h3 className="mt-5 text-base font-extrabold tracking-tight text-slate-900">Ambil Foto Presensi</h3>
              <ol className="mt-2 list-inside list-decimal space-y-0.5 text-[13px] text-slate-500">
                <li>Deteksi lokasi GPS-mu terhadap {locationLabel} (maksimal {Math.round(maxRadius)} m).</li>
                <li>Aktifkan kamera depan &amp; ambil foto selfie langsung.</li>
                <li>Kirim presensi sebelum tenggat berakhir.</li>
              </ol>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {/* LANGKAH 1: Lokasi */}
                <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Langkah 1 · Lokasi GPS</p>
                  {gpsStatus === "locating" && (
                    <p className="mt-3 text-sm font-semibold text-blue-600">Mendeteksi lokasi...</p>
                  )}
                  {gpsStatus === "idle" && (
                    <button
                      type="button"
                      onClick={locate}
                      className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
                    >
                      <Crosshair size={15} /> Ambil Lokasi
                    </button>
                  )}
                  {coords && gpsStatus !== "locating" && (
                    <div className="mt-3 space-y-1.5">
                      <p className={`text-sm font-semibold ${coords.dist <= maxRadius ? "text-emerald-600" : "text-rose-600"}`}>
                        {coords.dist <= maxRadius
                          ? `Dalam radius! Jarak: ${coords.dist} m`
                          : `Di luar radius: ${coords.dist} m, maksimal ${Math.round(maxRadius)} m`}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                      </p>
                      <button
                        type="button"
                        onClick={locate}
                        disabled={gpsStatus === "submitting"}
                        className="cursor-pointer text-[12px] font-semibold text-blue-600 disabled:opacity-50"
                      >
                        Ulangi deteksi
                      </button>
                    </div>
                  )}
                </div>

                {/* LANGKAH 2: Selfie */}
                <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Langkah 2 · Foto Selfie</p>
                  {!photo ? (
                    <>
                      <div className="relative mt-3 aspect-video overflow-hidden rounded-xl bg-slate-900/5">
                        <video ref={videoRef} playsInline muted className="h-full w-full scale-x-[-1] object-cover" />
                      </div>
                      <div className="mt-2 flex gap-2">
                        {cameraActive ? (
                          <button
                            type="button"
                            onClick={capture}
                            className="flex-1 cursor-pointer rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                          >
                            Jepret Foto
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={startCamera}
                            disabled={gpsStatus === "submitting"}
                            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            <Camera size={15} /> Buka Kamera Depan
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo} alt="Bukti presensi" className="mt-3 aspect-video w-full rounded-xl object-cover ring-1 ring-black/10" />
                      <button
                        type="button"
                        onClick={retakePhoto}
                        disabled={gpsStatus === "submitting"}
                        className="mt-2 cursor-pointer text-[12px] font-semibold text-blue-600 disabled:opacity-50"
                      >
                        Ambil ulang foto
                      </button>
                    </>
                  )}
                  <canvas ref={canvasRef} className="hidden" />
                </div>
              </div>

              {error && (
                <div role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-rose-50 p-3.5 text-sm text-rose-700 ring-1 ring-rose-200">
                  <AlertTriangle size={17} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold">{error}</p>
                    <p className="text-[12px] opacity-75">
                      Cek juga apakah GPS-mu aktif &amp; kamu berada di {locationLabel}.
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-5">
                <PrimaryButton
                  icon={Send}
                  onClick={submit}
                  disabled={
                    !coords ||
                    !photo ||
                    gpsStatus === "submitting" ||
                    !canSubmit ||
                    coords.dist > maxRadius
                  }
                >
                  {gpsStatus === "submitting" ? "Mengirim..." : "Kirim Presensi"}
                </PrimaryButton>
              </div>
            </>
          )}
        </DoubleBezel>
      )}
    </div>
  );
}
