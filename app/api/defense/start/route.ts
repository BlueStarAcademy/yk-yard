import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { startDefense } from "@/src/lib/defense-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as {
    difficulty?: string;
    sessionId?: string;
  };
  try {
    return NextResponse.json(
      await startDefense(session.user.id, body.difficulty ?? "normal", body.sessionId),
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "최후의 현장 출동 실패" },
      { status: 400 },
    );
  }
}
