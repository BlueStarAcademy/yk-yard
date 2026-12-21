import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { isRegionId } from "@/src/lib/layout";
import { unlockRegion } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as { regionId?: string };
  if (!body.regionId || !isRegionId(body.regionId)) {
    return NextResponse.json({ error: "알 수 없는 구역입니다." }, { status: 400 });
  }
  try {
    const state = await unlockRegion(session.user.id, body.regionId);
    return NextResponse.json(state);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "구역 개방 실패" },
      { status: 400 },
    );
  }
}
