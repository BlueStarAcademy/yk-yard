import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/src/lib/prisma";
import { expoCookie, loadExpoPlayer, publicPlayer } from "@/src/lib/expo-player";

export async function POST(request: Request) {
  let body: { loginId?: string; password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "요청 형식이 올바르지 않습니다." }, { status: 400 });
  }

  const loginId = body.loginId?.trim() ?? "";
  const password = body.password ?? "";
  const found = await prisma.expoPlayer.findUnique({ where: { loginId } });
  if (!found || !(await bcrypt.compare(password, found.passwordHash))) {
    return NextResponse.json({ error: "아이디 또는 비밀번호가 맞지 않습니다." }, { status: 401 });
  }
  const player = await loadExpoPlayer(found.id);
  if (!player) return NextResponse.json({ error: "계정을 찾지 못했습니다." }, { status: 404 });

  const response = NextResponse.json({ ok: true, player: publicPlayer(player) });
  response.cookies.set(expoCookie(player.id));
  return response;
}
