import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { upgradeJob } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as { jobId?: string };
  try {
    return NextResponse.json(await upgradeJob(session.user.id, body.jobId ?? ""));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "작업 강화 실패" },
      { status: 400 },
    );
  }
}
