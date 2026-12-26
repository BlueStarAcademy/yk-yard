import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { normalizePhone, validLoginId, validPhone } from "@/src/lib/expo-player";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const loginId = url.searchParams.get("loginId")?.trim() ?? "";
  const phone = normalizePhone(url.searchParams.get("phone") ?? "");

  if (loginId) {
    if (!validLoginId(loginId)) {
      return NextResponse.json({
        field: "loginId",
        available: false,
        taken: false,
        error: "아이디는 영문, 숫자, _ 6~16자입니다.",
      });
    }
    const exists = await prisma.expoPlayer.findUnique({ where: { loginId }, select: { id: true } });
    return NextResponse.json({
      field: "loginId",
      available: !exists,
      taken: !!exists,
      error: exists ? "이미 등록한 아이디입니다." : null,
    });
  }

  if (phone) {
    if (!validPhone(phone)) {
      return NextResponse.json({ field: "phone", available: false, taken: false, error: "연락처를 확인해 주세요." });
    }
    const exists = await prisma.expoPlayer.findUnique({ where: { phone }, select: { id: true } });
    return NextResponse.json({
      field: "phone",
      available: !exists,
      taken: !!exists,
      error: exists ? "이미 등록한 전화번호입니다." : null,
    });
  }

  return NextResponse.json({ error: "확인할 값이 없습니다." }, { status: 400 });
}
