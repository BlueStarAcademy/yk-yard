import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { maskLoginId, normalizePhone, validPhone } from "@/src/lib/expo-player";

export async function POST(request: Request) {
  let body: { realName?: string; phone?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "요청 형식이 올바르지 않습니다." }, { status: 400 });
  }

  const realName = body.realName?.trim() ?? "";
  const phone = normalizePhone(body.phone ?? "");
  if (realName.length < 2) {
    return NextResponse.json({ error: "이름(실명)을 입력해 주세요." }, { status: 400 });
  }
  if (!validPhone(phone)) {
    return NextResponse.json({ error: "연락처를 확인해 주세요." }, { status: 400 });
  }

  const player = await prisma.expoPlayer.findUnique({
    where: { phone },
    select: { loginId: true, realName: true },
  });
  if (!player || player.realName !== realName) {
    return NextResponse.json({ error: "이름과 휴대폰 번호가 맞는 참가자를 찾지 못했습니다." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, loginId: maskLoginId(player.loginId) });
}
