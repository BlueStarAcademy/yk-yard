import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { unlockMachine } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as { brandId?: string };
  try {
    return NextResponse.json(await unlockMachine(session.user.id, body.brandId ?? ""));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "장비 해금 실패" },
      { status: 400 },
    );
  }
}
