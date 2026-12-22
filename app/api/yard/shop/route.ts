import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { buyGearBox, openGearBox } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as {
    action?: string;
    boxId?: string;
    payWith?: string;
  };
  try {
    if (body.action === "open") {
      return NextResponse.json(await openGearBox(session.user.id, body.boxId ?? "standard"));
    }
    return NextResponse.json(
      await buyGearBox(session.user.id, body.boxId ?? "standard", body.payWith ?? "dirt"),
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "장비상자 처리 실패" },
      { status: 400 },
    );
  }
}
