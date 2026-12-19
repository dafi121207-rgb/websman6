import { cache } from "react";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { verifySession, SESSION_COOKIE } from "@/lib/session-token";
import type { SessionUser } from "@/lib/types";

export { signSession, verifySession, SESSION_COOKIE } from "@/lib/session-token";

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const payload = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: {
      id: true,
      identifier: true,
      name: true,
      role: true,
      kelas: true,
      tokenVersion: true,
    },
  });
  if (
    !user ||
    user.role !== payload.role ||
    user.identifier !== payload.identifier ||
    user.tokenVersion !== payload.tokenVersion
  ) {
    return null;
  }

  return {
    id: user.id,
    identifier: user.identifier,
    name: user.name,
    role: user.role as SessionUser["role"],
    kelas: user.kelas,
  };
});

export async function requireRole(
  roles: Array<"ADMIN" | "GURU" | "SISWA">
): Promise<SessionUser | null> {
  const session = await getSession();
  if (!session || !roles.includes(session.role)) return null;
  return session;
}
