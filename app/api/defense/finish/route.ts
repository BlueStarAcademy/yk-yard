import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { finishDefense } from "@/src/lib/defense-service";
import type { DefenseAction } from "@/src/lib/defense";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as {
    sessionId?: string;
    actions?: DefenseAction[];
    clearedMs?: number;
    abandon?: boolean;
  };
  if (!body.sessionId) {
    return NextResponse.json({ error: "sessionId가 필요합니다." }, { status: 400 });
  }
  try {
    return NextResponse.json(
      await finishDefense(
        session.user.id,
        body.sessionId,
        body.actions ?? [],
        body.clearedMs ?? 0,
        Boolean(body.abandon),
      ),
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "최후의 현장 결과 실패" },
      { status: 400 },
    );
  }
}
