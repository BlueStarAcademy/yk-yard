import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth";
import { getYardState } from "@/src/lib/yard-service";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  return NextResponse.json(await getYardState(session.user.id));
}
