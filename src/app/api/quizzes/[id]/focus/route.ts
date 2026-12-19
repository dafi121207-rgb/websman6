import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  FOCUS_COOLDOWN_MS,
  MAX_FOCUS_EVENTS,
  isValidFocusEventType,
  parseFocusEvents,
} from "@/lib/quiz-focus";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  const siswa = await requireRole(["SISWA"]);
  if (!siswa) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 403 });
  }

  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const type = isValidFocusEventType(body?.type) ? body.type : "TAB_HIDDEN";
  const now = new Date();
  const cutoff = new Date(now.getTime() - FOCUS_COOLDOWN_MS);

  const result = await prisma.$transaction(async (tx) => {
    const [session, attempt] = await Promise.all([
      tx.quizSession.findUnique({
        where: { quizId_userId: { quizId: id, userId: siswa.id } },
      }),
      tx.quizAttempt.findUnique({
        where: { quizId_userId: { quizId: id, userId: siswa.id } },
        select: { id: true },
      }),
    ]);

    if (!session) {
      return { status: 404 as const, payload: { error: "Sesi kuis tidak ditemukan" } };
    }
    if (attempt) {
      return {
        status: 200 as const,
        payload: { ok: true, recorded: false, tabSwitchCount: session.tabSwitchCount },
      };
    }
    if (now.getTime() > session.expiresAt.getTime()) {
      return {
        status: 200 as const,
        payload: { ok: true, recorded: false, tabSwitchCount: session.tabSwitchCount },
      };
    }
    if (session.lastFocusEventAt && session.lastFocusEventAt.getTime() > cutoff.getTime()) {
      return {
        status: 200 as const,
        payload: { ok: true, recorded: false, tabSwitchCount: session.tabSwitchCount },
      };
    }

    const events = parseFocusEvents(session.focusEvents);
    events.push({ at: now.toISOString(), type });
    const trimmed = events.slice(-MAX_FOCUS_EVENTS);

    const updated = await tx.quizSession.updateMany({
      where: {
        id: session.id,
        expiresAt: { gt: now },
        OR: [{ lastFocusEventAt: null }, { lastFocusEventAt: { lte: cutoff } }],
      },
      data: {
        tabSwitchCount: { increment: 1 },
        focusEvents: JSON.stringify(trimmed),
        lastFocusEventAt: now,
      },
    });

    if (updated.count === 0) {
      return {
        status: 200 as const,
        payload: { ok: true, recorded: false, tabSwitchCount: session.tabSwitchCount },
      };
    }

    return {
      status: 200 as const,
      payload: { ok: true, recorded: true, tabSwitchCount: session.tabSwitchCount + 1 },
    };
  });

  return NextResponse.json(result.payload, { status: result.status });
}
