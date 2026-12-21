import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { startExcavatorUpgrade } from "@/src/lib/yard-service";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  try {
    return NextResponse.json(await startExcavatorUpgrade(session.user.id));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "장비 강화 실패" },
      { status: 400 },
    );
  }
}
