import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/src/lib/prisma";
import { normalizePhone, validPhone } from "@/src/lib/expo-player";

export async function POST(request: Request) {
  let body: {
    realName?: string;
    phone?: string;
    loginId?: string;
    password?: string;
    passwordConfirm?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "요청 형식이 올바르지 않습니다." }, { status: 400 });
  }

  const realName = body.realName?.trim() ?? "";
  const phone = normalizePhone(body.phone ?? "");
  const loginId = body.loginId?.trim() ?? "";
  const password = body.password ?? "";
  const passwordConfirm = body.passwordConfirm ?? "";

  if (realName.length < 2) {
    return NextResponse.json({ error: "이름(실명)을 입력해 주세요." }, { status: 400 });
  }
  if (!validPhone(phone)) {
    return NextResponse.json({ error: "연락처를 확인해 주세요." }, { status: 400 });
  }
  if (!loginId) {
    return NextResponse.json({ error: "아이디를 입력해 주세요." }, { status: 400 });
  }
  if (!password) {
    return NextResponse.json({ error: "새 비밀번호를 입력해 주세요." }, { status: 400 });
  }
  if (password !== passwordConfirm) {
    return NextResponse.json({ error: "비밀번호가 서로 다릅니다." }, { status: 400 });
  }

  const player = await prisma.expoPlayer.findUnique({
    where: { loginId },
    select: { id: true, realName: true, phone: true },
  });
  if (!player || player.realName !== realName || player.phone !== phone) {
    return NextResponse.json({ error: "이름, 휴대폰 번호, 아이디가 모두 맞아야 합니다." }, { status: 404 });
  }

  await prisma.expoPlayer.update({
    where: { id: player.id },
    data: { passwordHash: await bcrypt.hash(password, 10) },
  });

  return NextResponse.json({ ok: true });
}
