"use client";

import { useState } from "react";
import { Download } from "lucide-react";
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
      ? { bg: "#fffbeb", border: "#fde68a", pillBg: "#fef3c7", pillText: "#92400e" }
      : place === 2
        ? { bg: "#f8fafc", border: "#e2e8f0", pillBg: "#f1f5f9", pillText: "#334155" }
        : { bg: "#fff7ed", border: "#fed7aa", pillBg: "#ffedd5", pillText: "#9a3412" };

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = palette.bg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  // Rank pill
  drawRoundedRect(ctx, x + w / 2 - 58, y + 20, 116, 30, 15);
  ctx.fillStyle = palette.pillBg;
  ctx.fill();
  ctx.fillStyle = palette.pillText;
  ctx.font = "700 15px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Peringkat #${place}`, x + w / 2, y + 40);

  if (!entry) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 18px system-ui, -apple-system, sans-serif";
    ctx.fillText("Belum ada", x + w / 2, y + h / 2 + 12);
    ctx.restore();
    return;
  }

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 21px system-ui, -apple-system, sans-serif";
  ctx.fillText(fitText(ctx, entry.displayName, w - 28), x + w / 2, y + 92);

  if (entry.kelas) {
    ctx.fillStyle = "#64748b";
    ctx.font = "500 16px system-ui, -apple-system, sans-serif";
    ctx.fillText(fitText(ctx, entry.kelas, w - 28), x + w / 2, y + 118);
  }

  ctx.fillStyle = "#17324d";
  ctx.font = "800 42px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${entry.score}`, x + w / 2, y + h - 54);

  ctx.fillStyle = "#64748b";
  ctx.font = "500 17px system-ui, -apple-system, sans-serif";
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

      // Quiet editorial workspace backdrop (#f6f7f5)
      ctx.fillStyle = "#f6f7f5";
      ctx.fillRect(0, 0, width, height);

      // Solid navy top editorial band (#17324d)
      ctx.fillStyle = "#17324d";
      ctx.fillRect(0, 0, width, 250);

      // Outer structural border (#dfe5e8)
      ctx.strokeStyle = "#dfe5e8";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 40, 290, width - 80, height - 380, 20);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.stroke();

      // School logo
      const logo = await loadOptionalLogo("/Logo_SMAN_6_GARUT.png");
      if (logo) {
        ctx.drawImage(logo, 64, 58, 72, 72);
      }

      const textStartX = logo ? 156 : 64;
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 18px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("SMAN 6 GARUT · TOP 10 LEADERBOARD PJOK", textStartX, 82);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 38px system-ui, -apple-system, sans-serif";
      ctx.fillText(fitText(ctx, quizTitle, width - textStartX - 64), textStartX, 134);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 20px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        fitText(ctx, `${moduleTitle} · ${totalParticipants} peserta selesai`, width - 128),
        64,
        198
      );

      // Podium (#2, #1, #3) inside white card
      ctx.fillStyle = "#17324d";
      ctx.font = "700 22px system-ui, -apple-system, sans-serif";
      ctx.fillText("Peringkat Teratas", 76, 338);

      const first = topEntries.find((e) => e.rank === 1);
      const second = topEntries.find((e) => e.rank === 2);
      const third = topEntries.find((e) => e.rank === 3);

      drawPodiumCard(ctx, second, 2, 76, 390, 294, 214);
      drawPodiumCard(ctx, first, 1, 393, 366, 294, 238);
      drawPodiumCard(ctx, third, 3, 710, 404, 294, 200);

      // Divider
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(76, 636);
      ctx.lineTo(width - 76, 636);
      ctx.stroke();

      // List #4 - #10
      const listRows = topEntries.filter((e) => e.rank > 3).slice(0, 7);
      ctx.fillStyle = "#17324d";
      ctx.font = "700 22px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Peringkat 10 Teratas Lainnya", 76, 680);

      if (listRows.length === 0) {
        ctx.fillStyle = "#64748b";
        ctx.font = "500 20px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          "Peringkat #4 – #10 akan tampil setelah peserta lain menyelesaikan kuis.",
          width / 2,
          760
        );
      } else {
        const rowHeight = 80;
        const rowGap = 10;
        listRows.forEach((row, idx) => {
          const y = 708 + idx * (rowHeight + rowGap);
          drawRoundedRect(ctx, 76, y, width - 152, rowHeight, 14);
          ctx.fillStyle = row.isCurrentUser ? "#eff6ff" : "#f8fafc";
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = row.isCurrentUser ? "#bfdbfe" : "#dfe5e8";
          ctx.stroke();

          ctx.fillStyle = "#64748b";
          ctx.font = "700 20px system-ui, -apple-system, sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(`#${row.rank}`, 102, y + 47);

          ctx.fillStyle = "#0f172a";
          ctx.font = "600 22px system-ui, -apple-system, sans-serif";
          const label = row.kelas ? `${row.displayName} (${row.kelas})` : row.displayName;
          ctx.fillText(fitText(ctx, label, 540), 164, y + 37);

          ctx.fillStyle = "#64748b";
          ctx.font = "500 17px system-ui, -apple-system, sans-serif";
          ctx.fillText(`Waktu: ${formatQuizDuration(row.durationSeconds)}`, 164, y + 63);

          ctx.textAlign = "right";
          ctx.fillStyle = "#17324d";
          ctx.font = "700 28px system-ui, -apple-system, sans-serif";
          ctx.fillText(`${row.score}`, width - 150, y + 48);
          ctx.fillStyle = "#64748b";
          ctx.font = "500 16px system-ui, -apple-system, sans-serif";
          ctx.fillText("poin", width - 102, y + 47);
        });
      }

      // Editorial footer
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      ctx.font = "500 18px system-ui, -apple-system, sans-serif";
      const dateStr = new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      ctx.fillText(`Diunduh ${dateStr}`, 44, height - 42);

      ctx.textAlign = "right";
      ctx.fillStyle = "#17324d";
      ctx.font = "600 18px system-ui, -apple-system, sans-serif";
      ctx.fillText("SMAN 6 Garut · Web Pembelajaran PJOK", width - 44, height - 42);

      const safeSlug =
        quizTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") || "kuis";
      const url = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = url;
      link.download = `ranking-top10-${safeSlug}.png`;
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
      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
    >
      <Download size={16} aria-hidden="true" />
      <span>{busy ? "Menyiapkan…" : "Unduh Top 10 (.png)"}</span>
    </button>
  );
}
