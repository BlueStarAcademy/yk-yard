import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { completeConstruction } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { buildingId?: string };
    return NextResponse.json(await completeConstruction(session.user.id, body.buildingId ?? ""));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "완료 처리에 실패했습니다." },
      { status: 400 },
    );
  }
}
