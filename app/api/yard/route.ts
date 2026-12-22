import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { getYardState } from "@/src/lib/yard-service";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  try {
    return NextResponse.json(await getYardState(session.user.id));
  } catch (error) {
    const message = error instanceof Error ? error.message : "기지 상태를 불러오지 못했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
