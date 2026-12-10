"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import {
  ArrowLeft,
  Award,
  ChevronDown,
  ChevronUp,
  Clock3,
  Crown,
  FileSpreadsheet,
  GraduationCap,
  Medal,
  Trophy,
} from "lucide-react";
import { formatQuizDuration, type QuizRankingData, type QuizRankingEntry } from "@/lib/quiz-ranking";
import QuizPosterDownloadButton from "@/components/QuizPosterDownloadButton";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function RankingRow({ row, highlightTopTen = false }: { row: QuizRankingEntry; highlightTopTen?: boolean }) {
  return (
    <li
      data-rank-row={highlightTopTen ? "top10" : undefined}
      value={row.rank}
      className={`group flex min-w-0 items-center gap-3 px-4 py-3.5 transition-colors sm:gap-4 sm:px-5 ${
        row.isCurrentUser
          ? "border-l-4 border-l-blue-700 bg-blue-50/80"
          : highlightTopTen
            ? "border-l-4 border-l-amber-400/80 bg-white hover:bg-slate-50/80"
            : "bg-white hover:bg-slate-50/70"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums ${
          highlightTopTen
            ? "bg-[#17324d] text-white shadow-xs"
            : "border border-slate-200 bg-slate-50 text-slate-600"
        }`}
      >
        #{row.rank}
      </span>

      <span
        aria-hidden="true"
        className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold sm:flex ${
          row.isCurrentUser
            ? "bg-blue-700 text-white"
            : highlightTopTen
              ? "bg-blue-50 text-[#17324d] ring-1 ring-blue-200"
              : "bg-slate-100 text-slate-600"
        }`}
      >
        {getInitials(row.displayName)}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="break-words text-sm font-semibold text-slate-900">{row.displayName}</p>
          {row.kelas && (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
              {row.kelas}
            </span>
          )}
          {row.isCurrentUser && (
            <span className="rounded-full bg-blue-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              Kamu
            </span>
          )}
        </div>
        <p className="mt-1 inline-flex items-center gap-1.5 text-xs tabular-nums text-slate-500">
          <Clock3 size={12} aria-hidden="true" className="text-slate-400" />
          <span>{formatQuizDuration(row.durationSeconds)}</span>
        </p>
      </div>

      <div className="shrink-0 text-right">
        <strong className="text-lg font-extrabold tabular-nums text-[#17324d]">{row.score}</strong>
        <p className="text-[11px] font-medium text-slate-500">poin</p>
      </div>
    </li>
  );
}

export default function QuizLeaderboard({
  data,
  backHref,
  backLabel,
  emptyCtaHref,
  emptyCtaLabel,
  showStudentBanner = false,
  showExportExcel = false,
}: {
  data: QuizRankingData;
  backHref: string;
  backLabel: string;
  emptyCtaHref?: string;
  emptyCtaLabel?: string;
  showStudentBanner?: boolean;
  showExportExcel?: boolean;
}) {
  const [showAll, setShowAll] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  const { quiz, entries } = data;
  const mine = entries.find((row) => row.isCurrentUser);
  const topTen = entries.filter((row) => row.rank <= 10);
  const topTenRest = topTen.filter((row) => row.rank > 3);
  const others = entries.filter((row) => row.rank > 10);

  useEffect(() => {
    if (!rootRef.current || entries.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-hero-banner]", {
        y: 12,
        opacity: 0,
        duration: 0.45,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });

      // Podium rises in ascending glory order: #3 -> #2 -> #1
      gsap.from(["[data-podium-place='3']", "[data-podium-place='2']", "[data-podium-place='1']"], {
        y: 26,
        opacity: 0,
        duration: 0.55,
        stagger: 0.12,
        delay: 0.1,
        ease: "back.out(1.35)",
        clearProps: "transform,opacity",
      });

      gsap.from("[data-rank-row='top10']", {
        y: 14,
        opacity: 0,
        duration: 0.38,
        stagger: 0.05,
        delay: 0.35,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });

      gsap.to("[data-podium-crown]", {
        y: -4,
        duration: 1.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, rootRef);

    return () => ctx.revert();
  }, [entries.length]);

  return (
    <section ref={rootRef} className="mx-auto w-full min-w-0 max-w-3xl pb-8">
      <Link
        href={backHref}
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700"
      >
        <ArrowLeft size={16} aria-hidden="true" /> {backLabel}
      </Link>

      {/* Academic Crest Hero */}
      <header
        data-hero-banner
        className="relative mt-3 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f243b] via-[#17324d] to-[#1e3a8a] p-6 text-white shadow-lg sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-44 w-44 rounded-full bg-amber-400/10 blur-xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 right-6 text-white/5"
        >
          <GraduationCap size={156} strokeWidth={1.2} />
        </div>

        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200">
                <Award size={13} aria-hidden="true" />
                Top 10 Leaderboard Akademik
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-blue-100">
                {quiz.moduleTitle}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {quiz.title}
            </h1>
            <p className="mt-1.5 text-sm text-blue-100/90">
              {entries.length} peserta selesai · Peringkat dinilai dari skor tertinggi &amp; waktu tercepat
            </p>
          </div>

          {entries.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <QuizPosterDownloadButton
                quizTitle={quiz.title}
                moduleTitle={quiz.moduleTitle}
                totalParticipants={entries.length}
                topEntries={topTen}
              />
              {showExportExcel && (
                <>
                  <a
                    href={`/api/quizzes/${quiz.id}/ranking/export?scope=top10`}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                  >
                    <FileSpreadsheet size={15} className="text-emerald-300" aria-hidden="true" />
                    <span>Excel Top 10</span>
                  </a>
                  <a
                    href={`/api/quizzes/${quiz.id}/ranking/export?scope=all`}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                  >
                    <FileSpreadsheet size={15} className="text-emerald-300" aria-hidden="true" />
                    <span>Excel Semua</span>
                  </a>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {!entries.length ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <Trophy size={28} aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#17324d]">Ranking belum tersedia</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Hasil akan muncul setelah ada peserta yang menyelesaikan kuis ini.
          </p>
          {emptyCtaHref && emptyCtaLabel && (
            <Link
              href={emptyCtaHref}
              className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              {emptyCtaLabel}
            </Link>
          )}
        </div>
      ) : (
        <>
          {showStudentBanner && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-5 py-3.5 text-[#17324d]">
              {mine ? (
                <>
                  <div className="flex items-center gap-2.5 text-sm font-medium">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#17324d] text-xs font-bold text-white tabular-nums">
                      #{mine.rank}
                    </span>
                    <span>
                      Peringkatmu saat ini {mine.rank <= 10 ? "— Masuk Top 10!" : ""}
                    </span>
                  </div>
                  <p className="text-sm font-semibold tabular-nums">
                    {mine.score} poin <span className="mx-2 text-slate-400">·</span>{" "}
                    {formatQuizDuration(mine.durationSeconds)}
                  </p>
                </>
              ) : (
                <p className="text-sm leading-relaxed">
                  Selesaikan kuis untuk mencatat waktu pengerjaan dan melihat peringkatmu di sini.
                </p>
              )}
            </div>
          )}

          {/* Academic Podium (#2, #1, #3) */}
          <section aria-labelledby="podium-title" className="mt-8">
            <div className="flex items-center justify-between gap-2">
              <h2 id="podium-title" className="text-lg font-bold text-[#17324d]">
                Podium Prestasi Terbaik
              </h2>
              <span className="text-xs font-medium text-slate-500">Top 3 Juara</span>
            </div>

            <div className="mt-6 grid grid-cols-3 items-end gap-2.5 sm:gap-4">
              {([2, 1, 3] as const).map((place) => {
                const winners = topTen.filter((row) => row.rank === place);
                const styles =
                  place === 1
                    ? {
                        card: "border-amber-300/90 bg-gradient-to-b from-amber-50/90 to-white shadow-md ring-1 ring-amber-200/70",
                        avatar: "bg-amber-500 text-white ring-4 ring-amber-100",
                        pillar: "border-amber-300 bg-gradient-to-b from-amber-100 via-amber-50 to-white text-amber-900 h-28 sm:h-36",
                        badgeLabel: "Terbaik #1",
                        badgeTone: "bg-amber-500 text-white",
                      }
                    : place === 2
                      ? {
                          card: "border-slate-200 bg-white shadow-xs",
                          avatar: "bg-slate-600 text-white ring-4 ring-slate-100",
                          pillar: "border-slate-300 bg-gradient-to-b from-slate-200/80 via-slate-100 to-white text-slate-700 h-20 sm:h-24",
                          badgeLabel: "Terbaik #2",
                          badgeTone: "bg-slate-600 text-white",
                        }
                      : {
                          card: "border-orange-200 bg-white shadow-xs",
                          avatar: "bg-orange-600 text-white ring-4 ring-orange-100",
                          pillar: "border-orange-300 bg-gradient-to-b from-orange-100 via-orange-50 to-white text-orange-900 h-14 sm:h-16",
                          badgeLabel: "Terbaik #3",
                          badgeTone: "bg-orange-600 text-white",
                        };

                return (
                  <div
                    key={place}
                    data-podium-place={place}
                    className="flex min-w-0 flex-col text-center"
                  >
                    <div className={`mb-2 rounded-2xl border p-2.5 sm:p-4 ${styles.card}`}>
                      {place === 1 && (
                        <div data-podium-crown className="mx-auto mb-1 flex justify-center text-amber-500">
                          <Crown size={20} aria-hidden="true" />
                        </div>
                      )}
                      {winners.length ? (
                        winners.map((row) => (
                          <div key={row.id} className="[&+div]:mt-4 [&+div]:border-t [&+div]:border-slate-100 [&+div]:pt-3">
                            <div
                              aria-hidden="true"
                              className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold sm:h-12 sm:w-12 sm:text-sm ${styles.avatar}`}
                            >
                              {getInitials(row.displayName)}
                            </div>
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${styles.badgeTone}`}
                            >
                              {styles.badgeLabel}
                            </span>
                            <p className="mt-2 break-words text-xs font-bold leading-snug text-slate-900 sm:text-sm">
                              {row.displayName}
                            </p>
                            {row.kelas && <p className="text-[11px] text-slate-500">{row.kelas}</p>}
                            {row.isCurrentUser && (
                              <p className="mt-0.5 text-[11px] font-bold text-blue-700">Kamu</p>
                            )}
                            <p className="mt-2 text-lg font-extrabold tabular-nums text-[#17324d] sm:text-2xl">
                              {row.score}
                              <span className="ml-1 text-[11px] font-medium text-slate-500">poin</span>
                            </p>
                            <p className="mt-1 inline-flex items-center justify-center gap-1 text-[11px] font-medium tabular-nums text-slate-500">
                              <Clock3 size={11} aria-hidden="true" />
                              {formatQuizDuration(row.durationSeconds)}
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="py-4">
                          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            {place === 1 ? <Trophy size={18} /> : <Medal size={18} />}
                          </div>
                          <p className="text-xs leading-5 text-slate-400">
                            Belum ada
                            <br />
                            peserta
                          </p>
                        </div>
                      )}
                    </div>

                    <div
                      aria-label={`Peringkat ${place}`}
                      className={`flex items-center justify-center rounded-t-xl border-t-4 border-x shadow-inner ${styles.pillar}`}
                    >
                      <span className="text-3xl font-black tabular-nums sm:text-4xl">{place}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            Jika nilai sama, peringkat diurutkan berdasarkan waktu pengerjaan tercepat. Unduhan poster
            menampilkan piagam Top 10 terbaik.
          </p>

          {topTenRest.length > 0 && (
            <section aria-labelledby="top-ten-ranks" className="mt-8">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 id="top-ten-ranks" className="text-lg font-bold text-[#17324d]">
                  Peringkat 10 Teratas
                </h2>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                  Top 10 Highlight
                </span>
              </div>
              <ol className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {topTenRest.map((row) => (
                  <RankingRow key={row.id} row={row} highlightTopTen />
                ))}
              </ol>
            </section>
          )}

          {others.length > 0 && (
            <section aria-labelledby="other-ranks" className="mt-6">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 cursor-pointer"
              >
                <span id="other-ranks">
                  {showAll ? "Sembunyikan" : "Lihat"} peringkat lainnya ({others.length} peserta di luar Top 10)
                </span>
                {showAll ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
              </button>
              {showAll && (
                <ol className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  {others.map((row) => (
                    <RankingRow key={row.id} row={row} />
                  ))}
                </ol>
              )}
            </section>
          )}
        </>
      )}
    </section>
  );
}
