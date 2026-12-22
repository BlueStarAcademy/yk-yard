import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { rushConstruction } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as { buildingId?: string };
  try {
    return NextResponse.json(await rushConstruction(session.user.id, body.buildingId ?? ""));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "즉시 완료 실패" },
      { status: 400 },
    );
  }
}
