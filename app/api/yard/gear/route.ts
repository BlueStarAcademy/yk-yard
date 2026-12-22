import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { upgradeGear } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as { gearId?: string; grade?: string };
  try {
    return NextResponse.json(
      await upgradeGear(session.user.id, body.gearId ?? "", body.grade ?? "normal"),
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "장비 강화 실패" },
      { status: 400 },
    );
  }
}
