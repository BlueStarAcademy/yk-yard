import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { isCollectKind } from "@/src/lib/materials";
import { collectYard } from "@/src/lib/yard-service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  let kind = "dirt";
  try {
    const body = (await request.json()) as { kind?: string };
    if (body?.kind) kind = body.kind;
  } catch {
    kind = "dirt";
  }
  if (!isCollectKind(kind)) {
    return NextResponse.json({ error: "알 수 없는 수거입니다." }, { status: 400 });
  }
  try {
    return NextResponse.json(await collectYard(session.user.id, kind));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "수거 실패" },
      { status: 400 },
    );
  }
}
