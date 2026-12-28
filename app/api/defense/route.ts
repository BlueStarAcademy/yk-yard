import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { defenseLobby } from "@/src/lib/defense-service";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  try {
    return NextResponse.json(await defenseLobby(session.user.id));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "최후의 현장 정보를 불러오지 못했습니다." },
      { status: 400 },
    );
  }
}
