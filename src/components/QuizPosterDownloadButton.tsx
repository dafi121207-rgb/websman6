"use client";

import { useState } from "react";
import { Download, Sparkles } from "lucide-react";
import { formatQuizDuration, type QuizRankingEntry } from "@/lib/quiz-ranking";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function loadOptionalLogo(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawPodiumCard(
  ctx: CanvasRenderingContext2D,
  entry: QuizRankingEntry | undefined,
  place: 1 | 2 | 3,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const palette =
    place === 1
      ? { bg: "#fef3c7", border: "#f59e0b", badge: "#d97706", text: "#78350f", medal: "🏆 #1" }
      : place === 2
        ? { bg: "#f1f5f9", border: "#94a3b8", badge: "#475569", text: "#1e293b", medal: "🥈 #2" }
        : { bg: "#ffedd5", border: "#fb923c", badge: "#ea580c", text: "#7c2d12", medal: "🥉 #3" };

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 24);
  ctx.fillStyle = palette.bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  // Medal pill
  drawRoundedRect(ctx, x + w / 2 - 64, y + 18, 128, 38, 19);
  ctx.fillStyle = palette.badge;
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(palette.medal, x + w / 2, y + 44);

  if (!entry) {
    ctx.fillStyle = "#64748b";
    ctx.font = "600 20px system-ui, -apple-system, sans-serif";
    ctx.fillText("Belum ada", x + w / 2, y + h / 2 + 12);
    ctx.restore();
    return;
  }

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
  const nameText = fitText(ctx, entry.displayName, w - 28);
  ctx.fillText(nameText, x + w / 2, y + 96);

  if (entry.kelas) {
    ctx.fillStyle = "#475569";
    ctx.font = "600 17px system-ui, -apple-system, sans-serif";
    ctx.fillText(fitText(ctx, entry.kelas, w - 28), x + w / 2, y + 124);
  }

  ctx.fillStyle = palette.text;
  ctx.font = "800 44px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${entry.score}`, x + w / 2, y + h - 56);

  ctx.fillStyle = "#475569";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText(`poin · ${formatQuizDuration(entry.durationSeconds)}`, x + w / 2, y + h - 24);
  ctx.restore();
}

export default function QuizPosterDownloadButton({
  quizTitle,
  moduleTitle,
  totalParticipants,
  topEntries,
}: {
  quizTitle: string;
  moduleTitle: string;
  totalParticipants: number;
  topEntries: QuizRankingEntry[];
}) {
  const [busy, setBusy] = useState(false);

  async function handleDownload() {
    if (busy || topEntries.length === 0) return;
    setBusy(true);
    try {
      const width = 1080;
      const height = 1440;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#0f243b");
      bgGrad.addColorStop(0.32, "#17324d");
      bgGrad.addColorStop(0.32, "#f8fafc");
      bgGrad.addColorStop(1, "#eef2ff");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Decorative subtle circles in header
      ctx.save();
      ctx.fillStyle = "rgba(59, 130, 246, 0.14)";
      ctx.beginPath();
      ctx.arc(960, 90, 180, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(120, 310, 120, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Optional school logo
      const logo = await loadOptionalLogo("/Logo_SMAN_6_GARUT.png");
      if (logo) {
        ctx.drawImage(logo, 72, 54, 68, 68);
      }

      // Header branding
      const textStartX = logo ? 158 : 72;
      ctx.fillStyle = "#93c5fd";
      ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("PJOK SMAN 6 GARUT · TOP 10 LEADERBOARD", textStartX, 82);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 40px system-ui, -apple-system, sans-serif";
      ctx.fillText(fitText(ctx, quizTitle, width - textStartX - 72), textStartX, 132);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "500 22px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        fitText(ctx, `${moduleTitle} · ${totalParticipants} Peserta · Urut Nilai & Kecepatan`, width - 144),
        72,
        186
      );

      // Podium (#2, #1, #3)
      const first = topEntries.find((e) => e.rank === 1);
      const second = topEntries.find((e) => e.rank === 2);
      const third = topEntries.find((e) => e.rank === 3);

      drawPodiumCard(ctx, second, 2, 72, 260, 296, 230);
      drawPodiumCard(ctx, first, 1, 392, 226, 296, 264);
      drawPodiumCard(ctx, third, 3, 712, 276, 296, 214);

      // Section label for #4 - #10
      const listRows = topEntries.filter((e) => e.rank > 3).slice(0, 7);
      ctx.fillStyle = "#17324d";
      ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("PERINGKAT TOP 10 LAINNYA", 72, 546);

      if (listRows.length === 0) {
        drawRoundedRect(ctx, 72, 574, width - 144, 120, 20);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#64748b";
        ctx.font = "500 22px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Peringkat #4 – #10 akan terisi saat peserta lain menyelesaikan kuis.", width / 2, 642);
      } else {
        const rowHeight = 92;
        const rowGap = 14;
        listRows.forEach((row, idx) => {
          const y = 574 + idx * (rowHeight + rowGap);
          drawRoundedRect(ctx, 72, y, width - 144, rowHeight, 18);
          ctx.fillStyle = row.isCurrentUser ? "#eff6ff" : "#ffffff";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = row.isCurrentUser ? "#3b82f6" : "#e2e8f0";
          ctx.stroke();

          // Rank badge
          drawRoundedRect(ctx, 94, y + 20, 56, 52, 14);
          ctx.fillStyle = "#17324d";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`#${row.rank}`, 122, y + 54);

          // Name & meta
          ctx.textAlign = "left";
          ctx.fillStyle = "#0f172a";
          ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
          const label = row.kelas ? `${row.displayName} (${row.kelas})` : row.displayName;
          ctx.fillText(fitText(ctx, label, 540), 172, y + 44);

          ctx.fillStyle = "#64748b";
          ctx.font = "500 19px system-ui, -apple-system, sans-serif";
          ctx.fillText(`Waktu: ${formatQuizDuration(row.durationSeconds)}`, 172, y + 74);

          // Score
          ctx.textAlign = "right";
          ctx.fillStyle = "#1d4ed8";
          ctx.font = "800 32px system-ui, -apple-system, sans-serif";
          ctx.fillText(`${row.score}`, width - 144, y + 56);
          ctx.fillStyle = "#64748b";
          ctx.font = "600 18px system-ui, -apple-system, sans-serif";
          ctx.fillText("poin", width - 94, y + 54);
        });
      }

      // Footer
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      ctx.font = "500 19px system-ui, -apple-system, sans-serif";
      const dateStr = new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      ctx.fillText(`Diunduh pada ${dateStr}`, 72, height - 56);

      ctx.textAlign = "right";
      ctx.fillStyle = "#17324d";
      ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
      ctx.fillText("SMAN 6 Garut · Web Pembelajaran PJOK", width - 72, height - 56);

      const safeSlug = quizTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "kuis";
      const url = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = url;
      link.download = `leaderboard-top10-${safeSlug}.png`;
      link.click();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={busy || topEntries.length === 0}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
    >
      {busy ? <Sparkles size={16} className="animate-spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
      <span>{busy ? "Membuat poster..." : "Unduh Poster Top 10 (.png)"}</span>
    </button>
  );
}
