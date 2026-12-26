import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { currentExpoPlayer, EXPO_TICKET_MAX, publicPlayer, regenExpoTickets } from "@/src/lib/expo-player";

export async function POST() {
  const player = await currentExpoPlayer();
  if (!player) return NextResponse.json({ error: "먼저 참가 등록을 해 주세요." }, { status: 401 });

  const regen = regenExpoTickets(player.tickets, player.ticketsAt);
  if (regen.tickets <= 0) {
    return NextResponse.json(
      { error: "도전 티켓이 없습니다.", player: publicPlayer({ ...player, ...regen }) },
      { status: 409 },
    );
  }

  const nextTickets = regen.tickets - 1;
  const updated = await prisma.expoPlayer.update({
    where: { id: player.id },
    data: {
      tickets: nextTickets,
      ticketsAt: regen.tickets >= EXPO_TICKET_MAX ? new Date() : regen.ticketsAt,
    },
  });
  return NextResponse.json({ ok: true, player: publicPlayer(updated) });
}
