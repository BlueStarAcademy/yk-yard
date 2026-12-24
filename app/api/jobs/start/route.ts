import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { startJob } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as { jobId?: string; stage?: number };
  try {
    return NextResponse.json(await startJob(session.user.id, body.jobId ?? "load-dirt", body.stage ?? 1));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "현장 시작 실패" },
      { status: 400 },
    );
  }
}
