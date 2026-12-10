"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock3,
  FileSpreadsheet,
  Medal,
  Trophy,
} from "lucide-react";
import { Badge } from "@/components/ui";
import { formatQuizDuration, type QuizRankingData, type QuizRankingEntry } from "@/lib/quiz-ranking";
import QuizPosterDownloadButton from "@/components/QuizPosterDownloadButton";

function RankingRow({
  row,
  animateTopTen = false,
}: {
  row: QuizRankingEntry;
  animateTopTen?: boolean;
}) {
  return (
    <li
      data-rank-row={animateTopTen ? "top10" : undefined}
      value={row.rank}
      className={`flex min-w-0 items-center gap-3 px-4 py-4 sm:gap-5 sm:px-5 ${
        row.isCurrentUser ? "bg-blue-50/70" : "bg-white"
      }`}
    >
      <span className="w-8 shrink-0 text-sm font-semibold tabular-nums text-slate-500">
        #{row.rank}
      </span>
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold text-slate-900">
          {row.displayName}
          {row.kelas && (
            <span className="ml-2 text-xs font-normal text-slate-500">({row.kelas})</span>
          )}
          {row.isCurrentUser && <span className="ml-2 text-xs font-semibold text-blue-700">Kamu</span>}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-xs tabular-nums text-slate-500">
          <Clock3 size={12} aria-hidden="true" />
          <span>{formatQuizDuration(row.durationSeconds)}</span>
        </p>
      </div>
      <div className="shrink-0 text-right">
        <strong className="text-lg tabular-nums text-[#17324d]">{row.score}</strong>
        <p className="text-xs text-slate-500">poin</p>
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
      gsap.from("[data-podium-place]", {
        y: 12,
        opacity: 0,
        duration: 0.42,
        stagger: 0.07,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });

      gsap.from("[data-rank-row='top10']", {
        y: 10,
        opacity: 0,
        duration: 0.35,
        stagger: 0.04,
        delay: 0.12,
        ease: "power2.out",
        clearProps: "transform,opacity",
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

      <header className="mt-4 border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <Badge tone="slate">{quiz.moduleTitle}</Badge>
            <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-[#17324d]">
              Ranking kuis
            </h1>
            <p className="mt-1.5 text-base font-medium text-slate-700">{quiz.title}</p>
            <p className="mt-1 text-sm text-slate-500">
              {entries.length} peserta telah menyelesaikan kuis
            </p>
          </div>

          {entries.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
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
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#dfe5e8] bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    <FileSpreadsheet size={16} className="text-emerald-700" aria-hidden="true" />
                    <span>Excel Top 10</span>
                  </a>
                  <a
                    href={`/api/quizzes/${quiz.id}/ranking/export?scope=all`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#dfe5e8] bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    <FileSpreadsheet size={16} className="text-emerald-700" aria-hidden="true" />
                    <span>Excel Semua</span>
                  </a>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {!entries.length ? (
        <div className="mt-8 rounded-xl border border-[#dfe5e8] bg-white p-8 text-center">
          <Trophy size={32} className="mx-auto text-blue-700" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-bold text-[#17324d]">Ranking belum tersedia</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Hasil akan muncul setelah ada peserta yang menyelesaikan kuis.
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
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#17324d] px-5 py-4 text-white">
              {mine ? (
                <>
                  <p className="text-sm">
                    Peringkatmu <strong className="ml-2 text-lg tabular-nums">#{mine.rank}</strong>
                  </p>
                  <p className="text-sm tabular-nums">
                    <strong>{mine.score}</strong> poin{" "}
                    <span className="mx-2 text-slate-300">·</span>{" "}
                    {formatQuizDuration(mine.durationSeconds)}
                  </p>
                </>
              ) : (
                <p className="text-sm leading-relaxed">
                  Selesaikan kuis untuk melihat peringkatmu di sini.
                </p>
              )}
            </div>
          )}

          <section aria-labelledby="podium-title" className="mt-8">
            <div className="flex items-center justify-between gap-2">
              <h2 id="podium-title" className="text-lg font-bold text-[#17324d]">
                Peringkat teratas
              </h2>
              <span className="text-xs font-medium text-slate-500">Top 3</span>
            </div>

            <div className="mt-6 grid grid-cols-3 items-end gap-2 border-b border-slate-200 sm:gap-4">
              {([2, 1, 3] as const).map((place) => {
                const winners = topTen.filter((row) => row.rank === place);
                const tone =
                  place === 1
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : place === 2
                      ? "border-slate-200 bg-slate-100 text-slate-700"
                      : "border-orange-200 bg-orange-50 text-orange-900";
                return (
                  <div
                    key={place}
                    data-podium-place={place}
                    className="flex min-w-0 flex-col text-center"
                  >
                    <div className="pb-4">
                      {winners.length ? (
                        winners.map((row) => (
                          <div key={row.id} className="px-1 [&+div]:mt-4">
                            <div
                              className={`mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full border sm:h-12 sm:w-12 ${tone}`}
                            >
                              {place === 1 ? (
                                <Trophy size={20} aria-hidden="true" />
                              ) : (
                                <Medal size={20} aria-hidden="true" />
                              )}
                            </div>
                            <p className="break-words text-xs font-semibold leading-5 text-slate-900 sm:text-sm">
                              {row.displayName}
                            </p>
                            {row.kelas && <p className="text-xs text-slate-500">{row.kelas}</p>}
                            {row.isCurrentUser && (
                              <p className="mt-1 text-xs font-semibold text-blue-700">Kamu</p>
                            )}
                            <p className="mt-2 text-lg font-bold tabular-nums text-[#17324d] sm:text-2xl">
                              {row.score}
                              <span className="block text-xs font-normal text-slate-500">poin</span>
                            </p>
                            <p className="mt-2 text-xs tabular-nums text-slate-500">
                              {formatQuizDuration(row.durationSeconds)}
                            </p>
                          </div>
                        ))
                      ) : (
                        <p className="px-1 text-xs leading-5 text-slate-500">
                          Belum ada
                          <br />
                          peserta
                        </p>
                      )}
                    </div>
                    <div
                      aria-label={`Peringkat ${place}`}
                      className={`flex items-center justify-center rounded-t-xl border border-b-0 ${tone} ${
                        place === 1 ? "h-28 sm:h-36" : place === 2 ? "h-20 sm:h-24" : "h-14 sm:h-16"
                      }`}
                    >
                      <span className="text-3xl font-bold tabular-nums sm:text-4xl">{place}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            Jika nilai sama, peringkat diurutkan berdasarkan waktu pengerjaan tercepat. Unduhan
            menyorot 10 peringkat teratas.
          </p>

          {topTenRest.length > 0 && (
            <section aria-labelledby="top-ten-ranks" className="mt-8">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 id="top-ten-ranks" className="text-lg font-bold text-[#17324d]">
                  Peringkat 10 Teratas
                </h2>
                <Badge tone="blue">Top 10</Badge>
              </div>
              <ol className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-[#dfe5e8] bg-white">
                {topTenRest.map((row) => (
                  <RankingRow key={row.id} row={row} animateTopTen />
                ))}
              </ol>
            </section>
          )}

          {others.length > 0 && (
            <section aria-labelledby="other-ranks" className="mt-6">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="flex min-h-11 w-full items-center justify-between rounded-xl border border-[#dfe5e8] bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <span id="other-ranks">
                  {showAll ? "Sembunyikan" : "Lihat"} peringkat lainnya ({others.length} peserta di luar Top 10)
                </span>
                {showAll ? (
                  <ChevronUp size={18} aria-hidden="true" />
                ) : (
                  <ChevronDown size={18} aria-hidden="true" />
                )}
              </button>
              {showAll && (
                <ol className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-xl border border-[#dfe5e8] bg-white">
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
