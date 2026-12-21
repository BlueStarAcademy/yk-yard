import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { equipGear, unequipGear } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  const body = (await request.json()) as { brandId?: string; gearId?: string; action?: string };
  try {
    const brandId = body.brandId ?? "";
    const gearId = body.gearId ?? "";
    if (body.action === "unequip") {
      return NextResponse.json(await unequipGear(session.user.id, brandId, gearId));
    }
    return NextResponse.json(await equipGear(session.user.id, brandId, gearId));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "장비 장착 실패" },
      { status: 400 },
    );
  }
}
