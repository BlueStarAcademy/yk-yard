import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { exchangeMaterials, tradeMaterial } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as {
    side?: string;
    material?: string;
    amount?: unknown;
    from?: string;
    to?: string;
  };
  try {
    if (body.side === "exchange") {
      return NextResponse.json(
        await exchangeMaterials(session.user.id, body.from ?? "", body.to ?? "", body.amount),
      );
    }
    return NextResponse.json(
      await tradeMaterial(session.user.id, body.side ?? "", body.material ?? "", body.amount),
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "재료 거래 실패" },
      { status: 400 },
    );
  }
}
