import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Jua } from "next/font/google";
import { auth } from "@/src/lib/auth";
import { YardClient } from "@/src/components/YardClient";
import { parseYardMonth } from "@/src/game/look/yardSeason";
import { Providers } from "../providers";

export const metadata: Metadata = {
  title: "YK건기 최후의 현장(TD) | YK건기 Games",
};

const toastFont = Jua({
  weight: "400",
  display: "swap",
  fallback: ["Malgun Gothic", "Apple SD Gothic Neo", "sans-serif"],
});

export default async function YardPage({
  searchParams,
}: {
  searchParams: Promise<{ bgMonth?: string | string[] }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const bgMonth = parseYardMonth((await searchParams).bgMonth);
  return (
    <Providers>
      <YardClient nickname={session.user.nickname} bgMonth={bgMonth} toastFontClass={toastFont.className} />
    </Providers>
  );
}
