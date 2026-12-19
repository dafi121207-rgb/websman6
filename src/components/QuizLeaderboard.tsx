"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock3,
  FileSpreadsheet,
  Trophy,
} from "lucide-react";
import { Badge } from "@/components/ui";
import RankCrown from "@/components/RankCrown";
import { formatFocusBadge, formatFocusEventTime, formatFocusEventType } from "@/lib/quiz-focus";
import { formatQuizDuration, type QuizRankingData, type QuizRankingEntry } from "@/lib/quiz-ranking";
import QuizPosterDownloadButton from "@/components/QuizPosterDownloadButton";
import RefreshButton from "@/components/RefreshButton";

function RankingRow({
  row,
  animateTopTen = false,
  showFocusNotes = false,
}: {
  row: QuizRankingEntry;
  animateTopTen?: boolean;
  showFocusNotes?: boolean;
}) {
  const focusCount = row.tabSwitchCount ?? 0;
  return (
    <li
      data-rank-row={animateTopTen ? "top10" : undefined}
      value={row.rank}
      aria-current={row.isCurrentUser ? "true" : undefined}
      className={`flex min-w-0 items-center gap-3 px-4 py-4 sm:gap-5 sm:px-5 ${
        row.isCurrentUser
          ? "bg-blue-50/70 shadow-[inset_3px_0_0_#2563eb]"
          : "bg-white"
      }`}
    >
      <span
        className={`w-8 shrink-0 text-sm font-bold tabular-nums ${
          row.isCurrentUser ? "text-blue-700" : "text-slate-500"
        }`}
      >
        #{row.rank}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-slate-900">
          <span className="min-w-0 break-words">{row.displayName}</span>
          {row.kelas && (
            <span className="text-xs font-normal text-slate-500">({row.kelas})</span>
          )}
          {row.isCurrentUser && <Badge tone="blue">Kamu</Badge>}
          {showFocusNotes && focusCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
              <AlertTriangle size={11} aria-hidden="true" />
              {formatFocusBadge(focusCount)}
            </span>
          )}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-xs tabular-nums text-slate-500">
          <Clock3 size={12} aria-hidden="true" />
          <span>{formatQuizDuration(row.durationSeconds)}</span>
        </p>
      </div>
      <div className="min-w-14 shrink-0 text-right">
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
  showFocusNotes = false,
}: {
  data: QuizRankingData;
  backHref: string;
  backLabel: string;
  emptyCtaHref?: string;
  emptyCtaLabel?: string;
  showStudentBanner?: boolean;
  showExportExcel?: boolean;
  showFocusNotes?: boolean;
}) {
  const [showAll, setShowAll] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  const { quiz, entries } = data;
  const mine = entries.find((row) => row.isCurrentUser);
  const topTen = entries.filter((row) => row.rank <= 10);
  const topTenRest = topTen.filter((row) => row.rank > 3);
  const others = entries.filter((row) => row.rank > 10);
  const flaggedEntries = showFocusNotes
    ? entries.filter((row) => (row.tabSwitchCount ?? 0) > 0)
    : [];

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

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:pt-1">
            <RefreshButton label="Refresh" />
            {entries.length > 0 && (
              <>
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
              </>
            )}
          </div>
        </div>
      </header>

      {!entries.length ? (
        <div className="mt-8 rounded-xl border border-[#dfe5e8] bg-white px-6 py-10 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
            <Trophy size={26} className="text-blue-700" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-[#17324d]">Ranking belum tersedia</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
            Hasil akan muncul setelah ada peserta yang menyelesaikan kuis.
          </p>
          {emptyCtaHref && emptyCtaLabel && (
            <Link
              href={emptyCtaHref}
              className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
            >
              {emptyCtaLabel}
            </Link>
          )}
        </div>
      ) : (
        <>
          {showStudentBanner && (
            <div className="mt-6 overflow-hidden rounded-xl bg-[#17324d] text-white">
              {mine ? (
                <div className="grid grid-cols-3 divide-x divide-white/10">
                  <div className="px-3 py-4 sm:px-5">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-300">
                      Peringkatmu
                    </p>
                    <p className="mt-1 text-2xl font-bold leading-none tabular-nums sm:text-3xl">
                      #{mine.rank}
                    </p>
                  </div>
                  <div className="px-3 py-4 sm:px-5">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-300">
                      Poin
                    </p>
                    <p className="mt-1 text-2xl font-bold leading-none tabular-nums sm:text-3xl">
                      {mine.score}
                    </p>
                  </div>
                  <div className="px-3 py-4 sm:px-5">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-300">
                      Waktu
                    </p>
                    <p className="mt-1 whitespace-nowrap text-[13px] font-semibold leading-tight tabular-nums sm:text-base">
                      {formatQuizDuration(mine.durationSeconds)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <p className="text-sm leading-relaxed">
                    Selesaikan kuis untuk melihat peringkatmu di sini.
                  </p>
                  {emptyCtaHref && emptyCtaLabel && (
                    <Link
                      href={emptyCtaHref}
                      className="inline-flex min-h-11 items-center rounded-lg bg-white/10 px-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                    >
                      {emptyCtaLabel}
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}

          <section
            aria-labelledby="podium-title"
            className="mt-8 overflow-hidden rounded-xl border border-[#dfe5e8] bg-white"
          >
            <div className="flex items-center justify-between gap-2 px-5 pt-5 sm:px-6">
              <h2 id="podium-title" className="text-lg font-bold text-[#17324d]">
                Peringkat teratas
              </h2>
              <span className="text-xs font-medium text-slate-500">Top 3</span>
            </div>

            <div className="mt-6 grid grid-cols-3 items-end gap-2 px-5 sm:gap-4 sm:px-6">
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
                    <p className="sr-only">Peringkat {place}</p>
                    <div className="pb-4">
                      {winners.length ? (
                        winners.map((row) => (
                          <div key={row.id} className="px-1 [&+div]:mt-4">
                            <div className="mb-2">
                              <RankCrown place={place} />
                            </div>
                            <p className="break-words text-xs font-semibold leading-5 text-slate-900 sm:text-sm">
                              {row.displayName}
                            </p>
                            {row.kelas && <p className="text-xs text-slate-500">{row.kelas}</p>}
                            {row.isCurrentUser && (
                              <p className="mt-1">
                                <Badge tone="blue">Kamu</Badge>
                              </p>
                            )}
                            {showFocusNotes && (row.tabSwitchCount ?? 0) > 0 && (
                              <p className="mt-1.5">
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">
                                  <AlertTriangle size={10} aria-hidden="true" />
                                  {formatFocusBadge(row.tabSwitchCount ?? 0)}
                                </span>
                              </p>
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
                      aria-hidden="true"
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
                  Peringkat 4–10
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  {topTenRest.length} peserta
                </span>
              </div>
              <ol className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-[#dfe5e8] bg-white">
                {topTenRest.map((row) => (
                  <RankingRow
                    key={row.id}
                    row={row}
                    animateTopTen
                    showFocusNotes={showFocusNotes}
                  />
                ))}
              </ol>
            </section>
          )}

          {others.length > 0 && (
            <section aria-labelledby="other-ranks" className="mt-6">
              <h2 id="other-ranks" className="sr-only">
                Peringkat lainnya
              </h2>
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                aria-expanded={showAll}
                className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-[#dfe5e8] bg-white px-4 py-3 text-left transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-[#17324d]">
                    Peringkat lainnya
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {others.length} peserta di luar Top 10
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-blue-700">
                  {showAll ? "Sembunyikan" : "Tampilkan"}
                  {showAll ? (
                    <ChevronUp size={18} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={18} aria-hidden="true" />
                  )}
                </span>
              </button>
              {showAll && (
                <ol className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-xl border border-[#dfe5e8] bg-white">
                  {others.map((row) => (
                    <RankingRow
                      key={row.id}
                      row={row}
                      showFocusNotes={showFocusNotes}
                    />
                  ))}
                </ol>
              )}
            </section>
          )}

          {showFocusNotes && flaggedEntries.length > 0 && (
            <section
              aria-labelledby="focus-notes-title"
              className="mt-8 rounded-xl border border-amber-200 bg-amber-50/70 p-5"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <h2 id="focus-notes-title" className="text-base font-bold text-amber-950">
                    Catatan Keluar Tab ({flaggedEntries.length} siswa)
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-amber-900/90">
                    Catatan ini hanya indikator untuk pemeriksaan guru (bisa dipicu notifikasi atau panggilan), bukan bukti otomatis kecurangan dan tidak mengubah nilai siswa.
                  </p>
                </div>
              </div>
              <ul className="mt-4 divide-y divide-amber-200/80 rounded-xl border border-amber-200 bg-white">
                {flaggedEntries.map((row) => (
                  <li key={row.id} className="px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">
                        {row.displayName}
                        {row.kelas && (
                          <span className="ml-1.5 text-xs font-normal text-slate-500">
                            ({row.kelas})
                          </span>
                        )}
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                        {formatFocusBadge(row.tabSwitchCount ?? 0)}
                      </span>
                    </div>
                    {(row.focusEvents?.length ?? 0) > 0 && (
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {row.focusEvents?.map((event, idx) => (
                          <li
                            key={`${event.at}-${idx}`}
                            className="rounded-lg bg-slate-50 px-2 py-1 text-[11px] text-slate-700 ring-1 ring-slate-200 tabular-nums"
                          >
                            {formatFocusEventTime(event.at)} WIB · {formatFocusEventType(event.type)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  );
}
