import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { startPartUpgrade } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as { brandId?: string; part?: string };
  try {
    return NextResponse.json(
      await startPartUpgrade(session.user.id, body.brandId ?? "", body.part ?? ""),
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "부품 강화 실패" },
      { status: 400 },
    );
  }
}
