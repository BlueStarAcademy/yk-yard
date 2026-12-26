import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { currentExpoPlayer } from "@/src/lib/expo-player";
import { scoopPoints } from "@/src/game/play/scoop";

export async function POST(request: Request) {
  const player = await currentExpoPlayer();
  if (!player) return NextResponse.json({ error: "먼저 참가 등록을 해 주세요." }, { status: 401 });

  let body: { kg?: number; clearedMs?: number };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "요청 형식이 올바르지 않습니다." }, { status: 400 });
  }

  const kg = Math.max(0, Math.round(Number(body.kg) || 0));
  const clearedMs = Math.max(0, Math.round(Number(body.clearedMs) || 0));
  const points = scoopPoints(kg);
  await prisma.expoScore.create({
    data: { playerId: player.id, kg, points, clearedMs },
  });
  return NextResponse.json({ ok: true, points });
}
