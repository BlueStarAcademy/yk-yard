import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { claimMission } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as { missionId?: string };
  try {
    const state = await claimMission(session.user.id, body.missionId ?? "");
    return NextResponse.json(state);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "미션 완료 실패" },
      { status: 400 },
    );
  }
}
