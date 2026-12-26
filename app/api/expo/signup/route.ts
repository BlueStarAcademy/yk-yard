import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/src/lib/prisma";
import {
  expoCookie,
  normalizePhone,
  publicPlayer,
  validLoginId,
  validPhone,
} from "@/src/lib/expo-player";

export async function POST(request: Request) {
  let body: {
    consent?: boolean;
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

  if (!body.consent) {
    return NextResponse.json({ error: "개인정보 수집·이용에 동의해 주세요." }, { status: 400 });
  }
  if (realName.length < 2) {
    return NextResponse.json({ error: "이름(실명)을 입력해 주세요." }, { status: 400 });
  }
  if (!validPhone(phone)) {
    return NextResponse.json({ error: "연락처를 확인해 주세요." }, { status: 400 });
  }
  if (!validLoginId(loginId)) {
    return NextResponse.json({ error: "아이디는 영문, 숫자, _ 6~16자입니다." }, { status: 400 });
  }
  if (!password) {
    return NextResponse.json({ error: "비밀번호를 입력해 주세요." }, { status: 400 });
  }
  if (password !== passwordConfirm) {
    return NextResponse.json({ error: "비밀번호가 서로 다릅니다." }, { status: 400 });
  }

  const [idTaken, phoneTaken] = await Promise.all([
    prisma.expoPlayer.findUnique({ where: { loginId }, select: { id: true } }),
    prisma.expoPlayer.findUnique({ where: { phone }, select: { id: true } }),
  ]);
  if (idTaken) return NextResponse.json({ error: "이미 등록한 아이디입니다.", field: "loginId", taken: true }, { status: 409 });
  if (phoneTaken) return NextResponse.json({ error: "이미 등록한 전화번호입니다.", field: "phone", taken: true }, { status: 409 });

  const player = await prisma.expoPlayer.create({
    data: {
      loginId,
      phone,
      realName,
      passwordHash: await bcrypt.hash(password, 10),
    },
  });

  const response = NextResponse.json({ ok: true, player: publicPlayer(player) });
  response.cookies.set(expoCookie(player.id));
  return response;
}
