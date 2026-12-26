import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const EXPO_TICKET_MAX = 10;
export const EXPO_TICKET_MS = 10 * 60 * 1000;
export const EXPO_COOKIE = "yk-expo.player";

export type ExpoTicketState = {
  tickets: number;
  ticketsAt: Date;
  nextMs: number;
};

function secret() {
  return process.env.AUTH_SECRET || "yk-expo-dev-secret";
}

export function signExpoPlayer(playerId: string) {
  const sig = createHmac("sha256", secret()).update(playerId).digest("hex");
  return `${playerId}.${sig}`;
}

export function readExpoPlayerId(token: string | undefined) {
  if (!token) return null;
  const cut = token.lastIndexOf(".");
  if (cut < 1) return null;
  const playerId = token.slice(0, cut);
  const sig = token.slice(cut + 1);
  const expected = createHmac("sha256", secret()).update(playerId).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return playerId;
}

export function normalizePhone(raw: string) {
  return raw.replace(/\D/g, "");
}

export function validPhone(phone: string) {
  return /^01[016789]\d{7,8}$/.test(phone);
}

export function validLoginId(loginId: string) {
  return /^[a-zA-Z0-9_]{6,16}$/.test(loginId);
}

export function maskLoginId(loginId: string) {
  return loginId
    .split("")
    .map((char, index) => (index >= 2 && index <= 4 ? "*" : char))
    .join("");
}

export function regenExpoTickets(tickets: number, ticketsAt: Date, now = new Date()): ExpoTicketState {
  const capped = Math.max(0, Math.min(EXPO_TICKET_MAX, tickets));
  if (capped >= EXPO_TICKET_MAX) {
    return { tickets: EXPO_TICKET_MAX, ticketsAt: now, nextMs: 0 };
  }
  const elapsed = Math.max(0, now.getTime() - ticketsAt.getTime());
  const gained = Math.floor(elapsed / EXPO_TICKET_MS);
  if (gained <= 0) {
    return { tickets: capped, ticketsAt, nextMs: EXPO_TICKET_MS - elapsed };
  }
  const next = Math.min(EXPO_TICKET_MAX, capped + gained);
  const at = next >= EXPO_TICKET_MAX ? now : new Date(ticketsAt.getTime() + gained * EXPO_TICKET_MS);
  return {
    tickets: next,
    ticketsAt: at,
    nextMs: next >= EXPO_TICKET_MAX ? 0 : EXPO_TICKET_MS - (now.getTime() - at.getTime()),
  };
}

export async function loadExpoPlayer(playerId: string) {
  const player = await prisma.expoPlayer.findUnique({ where: { id: playerId } });
  if (!player) return null;
  const regen = regenExpoTickets(player.tickets, player.ticketsAt);
  if (regen.tickets !== player.tickets || regen.ticketsAt.getTime() !== player.ticketsAt.getTime()) {
    return prisma.expoPlayer.update({
      where: { id: player.id },
      data: { tickets: regen.tickets, ticketsAt: regen.ticketsAt },
    });
  }
  return player;
}

export async function currentExpoPlayer() {
  const jar = await cookies();
  const playerId = readExpoPlayerId(jar.get(EXPO_COOKIE)?.value);
  if (!playerId) return null;
  return loadExpoPlayer(playerId);
}

export function expoCookie(playerId: string) {
  return {
    name: EXPO_COOKIE,
    value: signExpoPlayer(playerId),
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 12,
  };
}

export function publicPlayer(player: {
  loginId: string;
  tickets: number;
  ticketsAt: Date;
}) {
  const regen = regenExpoTickets(player.tickets, player.ticketsAt);
  return {
    loginId: player.loginId,
    tickets: regen.tickets,
    ticketMax: EXPO_TICKET_MAX,
    nextMs: regen.nextMs,
  };
}
