import { NextResponse } from "next/server";
import { currentExpoPlayer, EXPO_COOKIE, publicPlayer } from "@/src/lib/expo-player";

export async function GET() {
  const player = await currentExpoPlayer();
  if (!player) return NextResponse.json({ player: null });
  return NextResponse.json({ player: publicPlayer(player) });
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: EXPO_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
