import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/src/lib/prisma";
import { ensureYard } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    loginId?: string;
    password?: string;
    nickname?: string;
  };
  const loginId = body.loginId?.trim() ?? "";
  const password = body.password ?? "";
  const nickname = body.nickname?.trim() || loginId;

  if (loginId.length < 3 || password.length < 4) {
    return NextResponse.json({ error: "아이디 3자, 비밀번호 4자 이상 필요합니다." }, { status: 400 });
  }

  const exists = await prisma.user.findUnique({ where: { loginId } });
  if (exists) {
    return NextResponse.json({ error: "이미 있는 아이디입니다." }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      loginId,
      nickname,
      passwordHash: await bcrypt.hash(password, 10),
    },
  });
  await ensureYard(user.id);
  return NextResponse.json({ ok: true });
}
