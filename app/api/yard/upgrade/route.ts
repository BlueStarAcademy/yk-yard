import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { BUILDING_IDS, type BuildingId } from "@/src/lib/balance";
import { startUpgrade } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as { buildingId?: string };
  if (!BUILDING_IDS.includes(body.buildingId as BuildingId)) {
    return NextResponse.json({ error: "알 수 없는 건물입니다." }, { status: 400 });
  }
  try {
    const state = await startUpgrade(session.user.id, body.buildingId as BuildingId);
    return NextResponse.json(state);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "업그레이드 실패" },
      { status: 400 },
    );
  }
}
