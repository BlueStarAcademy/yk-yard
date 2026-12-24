import { redirect } from "next/navigation";
import { auth } from "@/src/lib/auth";
import { YardClient } from "@/src/components/YardClient";
import { parseYardMonth } from "@/src/game/look/yardSeason";
import { Providers } from "../providers";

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
      <YardClient nickname={session.user.nickname} bgMonth={bgMonth} />
    </Providers>
  );
}
