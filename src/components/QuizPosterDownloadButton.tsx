"use client";

import { useState } from "react";
import { Download, Sparkles } from "lucide-react";
import { formatQuizDuration, type QuizRankingEntry } from "@/lib/quiz-ranking";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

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

function drawCrown(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(-22, 10);
  ctx.lineTo(-26, -10);
  ctx.lineTo(-10, 0);
  ctx.lineTo(0, -16);
  ctx.lineTo(10, 0);
  ctx.lineTo(26, -10);
  ctx.lineTo(22, 10);
  ctx.closePath();
  ctx.fillStyle = "#f59e0b";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#b45309";
  ctx.stroke();
  ctx.restore();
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
      ? {
          bg: "#fffbeb",
          border: "#f59e0b",
          badge: "#d97706",
          avatarBg: "#f59e0b",
          text: "#78350f",
          label: "TERBAIK #1",
        }
      : place === 2
        ? {
            bg: "#ffffff",
            border: "#94a3b8",
            badge: "#475569",
            avatarBg: "#475569",
            text: "#1e293b",
            label: "TERBAIK #2",
          }
        : {
            bg: "#fff7ed",
            border: "#fb923c",
            badge: "#ea580c",
            avatarBg: "#ea580c",
            text: "#7c2d12",
            label: "TERBAIK #3",
          };

  ctx.save();
  if (place === 1) {
    drawCrown(ctx, x + w / 2, y - 16);
  }

  drawRoundedRect(ctx, x, y, w, h, 24);
  ctx.fillStyle = palette.bg;
  ctx.fill();
  ctx.lineWidth = place === 1 ? 4 : 2.5;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  if (!entry) {
    drawRoundedRect(ctx, x + w / 2 - 64, y + 18, 128, 32, 16);
    ctx.fillStyle = palette.badge;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(palette.label, x + w / 2, y + 40);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 19px system-ui, -apple-system, sans-serif";
    ctx.fillText("Belum ada", x + w / 2, y + h / 2 + 16);
    ctx.restore();
    return;
  }

  // Avatar monogram
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 48, 28, 0, Math.PI * 2);
  ctx.fillStyle = palette.avatarBg;
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 20px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(getInitials(entry.displayName), x + w / 2, y + 55);

  // Badge pill
  drawRoundedRect(ctx, x + w / 2 - 62, y + 86, 124, 28, 14);
  ctx.fillStyle = palette.badge;
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
  ctx.fillText(palette.label, x + w / 2, y + 105);

  // Name & class
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(fitText(ctx, entry.displayName, w - 28), x + w / 2, y + 142);

  if (entry.kelas) {
    ctx.fillStyle = "#64748b";
    ctx.font = "600 16px system-ui, -apple-system, sans-serif";
    ctx.fillText(fitText(ctx, entry.kelas, w - 28), x + w / 2, y + 166);
  }

  // Score & duration
  ctx.fillStyle = palette.text;
  ctx.font = "800 42px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${entry.score}`, x + w / 2, y + h - 50);

  ctx.fillStyle = "#475569";
  ctx.font = "600 17px system-ui, -apple-system, sans-serif";
  ctx.fillText(`poin · ${formatQuizDuration(entry.durationSeconds)}`, x + w / 2, y + h - 22);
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

      // Academic backdrop (navy crest header + clean ivory/slate lower board)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#0f243b");
      bgGrad.addColorStop(0.28, "#17324d");
      bgGrad.addColorStop(0.28, "#f8fafc");
      bgGrad.addColorStop(1, "#eef2ff");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Decorative subtle header circles
      ctx.save();
      ctx.fillStyle = "rgba(251, 191, 36, 0.10)";
      ctx.beginPath();
      ctx.arc(980, 75, 170, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(59, 130, 246, 0.12)";
      ctx.beginPath();
      ctx.arc(90, 250, 120, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Double certificate frame
      ctx.save();
      ctx.strokeStyle = "rgba(217, 119, 6, 0.45)";
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 28);
      ctx.stroke();

      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 40, 40, width - 80, height - 80, 22);
      ctx.stroke();
      ctx.restore();

      // Optional school logo in circular crest badge
      const logo = await loadOptionalLogo("/Logo_SMAN_6_GARUT.png");
      if (logo) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(108, 108, 42, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.clip();
        ctx.drawImage(logo, 72, 72, 72, 72);
        ctx.restore();
      }

      // Academic ribbon pill
      const textStartX = logo ? 170 : 72;
      drawRoundedRect(ctx, textStartX, 66, 336, 34, 17);
      ctx.fillStyle = "rgba(251, 191, 36, 0.2)";
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#fde68a";
      ctx.font = "bold 16px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("PIAGAM LEADERBOARD · TOP 10 PJOK", textStartX + 18, 89);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 38px system-ui, -apple-system, sans-serif";
      ctx.fillText(fitText(ctx, quizTitle, width - textStartX - 72), textStartX, 142);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "500 20px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        fitText(
          ctx,
          `${moduleTitle} · ${totalParticipants} Peserta · Skor Tertinggi & Waktu Tercepat`,
          width - 144
        ),
        72,
        196
      );

      // Podium (#2, #1, #3)
      const first = topEntries.find((e) => e.rank === 1);
      const second = topEntries.find((e) => e.rank === 2);
      const third = topEntries.find((e) => e.rank === 3);

      drawPodiumCard(ctx, second, 2, 72, 286, 296, 258);
      drawPodiumCard(ctx, first, 1, 392, 252, 296, 292);
      drawPodiumCard(ctx, third, 3, 712, 302, 296, 242);

      // Section label for #4 - #10
      const listRows = topEntries.filter((e) => e.rank > 3).slice(0, 7);
      ctx.fillStyle = "#17324d";
      ctx.font = "800 23px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("PERINGKAT 10 TERATAS LAINNYA", 72, 594);

      drawRoundedRect(ctx, width - 252, 568, 180, 32, 16);
      ctx.fillStyle = "#fef3c7";
      ctx.fill();
      ctx.fillStyle = "#92400e";
      ctx.font = "bold 15px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TOP 10 HONOR ROLL", width - 162, 590);

      if (listRows.length === 0) {
        drawRoundedRect(ctx, 72, 622, width - 144, 120, 20);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#64748b";
        ctx.font = "500 21px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Peringkat #4 – #10 akan terisi saat peserta lain menyelesaikan kuis.", width / 2, 690);
      } else {
        const rowHeight = 86;
        const rowGap = 13;
        listRows.forEach((row, idx) => {
          const y = 622 + idx * (rowHeight + rowGap);
          drawRoundedRect(ctx, 72, y, width - 144, rowHeight, 18);
          ctx.fillStyle = row.isCurrentUser ? "#eff6ff" : "#ffffff";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = row.isCurrentUser ? "#3b82f6" : "#e2e8f0";
          ctx.stroke();

          // Left academic accent bar
          drawRoundedRect(ctx, 72, y + 14, 8, rowHeight - 28, 4);
          ctx.fillStyle = row.isCurrentUser ? "#1d4ed8" : "#d97706";
          ctx.fill();

          // Rank badge
          drawRoundedRect(ctx, 98, y + 18, 52, 50, 14);
          ctx.fillStyle = "#17324d";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`#${row.rank}`, 124, y + 50);

          // Name & duration
          ctx.textAlign = "left";
          ctx.fillStyle = "#0f172a";
          ctx.font = "bold 23px system-ui, -apple-system, sans-serif";
          const label = row.kelas ? `${row.displayName} (${row.kelas})` : row.displayName;
          ctx.fillText(fitText(ctx, label, 530), 170, y + 40);

          ctx.fillStyle = "#64748b";
          ctx.font = "500 18px system-ui, -apple-system, sans-serif";
          ctx.fillText(`Waktu penyelesaian: ${formatQuizDuration(row.durationSeconds)}`, 170, y + 68);

          // Score
          ctx.textAlign = "right";
          ctx.fillStyle = "#17324d";
          ctx.font = "800 30px system-ui, -apple-system, sans-serif";
          ctx.fillText(`${row.score}`, width - 144, y + 53);
          ctx.fillStyle = "#64748b";
          ctx.font = "600 17px system-ui, -apple-system, sans-serif";
          ctx.fillText("poin", width - 94, y + 51);
        });
      }

      // Academic Seal Footer
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(72, height - 102);
      ctx.lineTo(width - 72, height - 102);
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      ctx.font = "500 18px system-ui, -apple-system, sans-serif";
      const dateStr = new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      ctx.fillText(`Diterbitkan ${dateStr}`, 72, height - 62);

      ctx.textAlign = "right";
      ctx.fillStyle = "#17324d";
      ctx.font = "bold 19px system-ui, -apple-system, sans-serif";
      ctx.fillText("SMAN 6 Garut · Web Pembelajaran PJOK", width - 72, height - 62);

      const safeSlug =
        quizTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") || "kuis";
      const url = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = url;
      link.download = `piagam-top10-${safeSlug}.png`;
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
      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#0f243b] shadow-sm transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
    >
      {busy ? (
        <Sparkles size={15} className="animate-spin" aria-hidden="true" />
      ) : (
        <Download size={15} aria-hidden="true" />
      )}
      <span>{busy ? "Membuat piagam..." : "Unduh Piagam Top 10 (.png)"}</span>
    </button>
  );
}
