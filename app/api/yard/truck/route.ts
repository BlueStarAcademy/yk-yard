import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { actTruck } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as { action?: string };
  try {
    return NextResponse.json(await actTruck(session.user.id, body.action ?? ""));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "트럭 요청 실패" },
      { status: 400 },
    );
  }
}
