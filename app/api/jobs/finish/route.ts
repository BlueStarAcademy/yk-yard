import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { finishJob } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as {
    sessionId?: string;
    loads?: number;
    clearedMs?: number;
    perfects?: number;
    goods?: number;
    successes?: number;
    misses?: number;
  };
  if (!body.sessionId) {
    return NextResponse.json({ error: "sessionId가 필요합니다." }, { status: 400 });
  }
  try {
    return NextResponse.json(
      await finishJob(
        session.user.id,
        body.sessionId,
        body.loads ?? 0,
        body.clearedMs ?? 0,
        body.perfects ?? 0,
        body.goods ?? 0,
        body.successes,
        body.misses,
      ),
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "보상 지급 실패" },
      { status: 400 },
    );
  }
}
