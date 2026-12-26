import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { normalizePhone, validPhone } from "@/src/lib/expo-player";

export async function POST(request: Request) {
  let body: { realName?: string; phone?: string; loginId?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "요청 형식이 올바르지 않습니다." }, { status: 400 });
  }

  const realName = body.realName?.trim() ?? "";
  const phone = normalizePhone(body.phone ?? "");
  const loginId = body.loginId?.trim() ?? "";
  if (realName.length < 2) {
    return NextResponse.json({ error: "이름(실명)을 입력해 주세요." }, { status: 400 });
  }
  if (!validPhone(phone)) {
    return NextResponse.json({ error: "연락처를 확인해 주세요." }, { status: 400 });
  }
  if (!loginId) {
    return NextResponse.json({ error: "아이디를 입력해 주세요." }, { status: 400 });
  }

  const player = await prisma.expoPlayer.findUnique({
    where: { loginId },
    select: { realName: true, phone: true },
  });
  if (!player || player.realName !== realName || player.phone !== phone) {
    return NextResponse.json({ error: "이름, 휴대폰 번호, 아이디가 모두 맞아야 합니다." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
