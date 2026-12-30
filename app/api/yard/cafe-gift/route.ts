import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { claimCafeGift } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  try {
    const body = (await request.json().catch(() => null)) as { confirmOverflow?: boolean } | null;
    return NextResponse.json(await claimCafeGift(session.user.id, body?.confirmOverflow === true));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "선물상자 수령 실패" },
      { status: 400 },
    );
  }
}
