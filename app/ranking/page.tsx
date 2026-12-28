import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/src/lib/auth";
import { RankingClient } from "@/src/components/RankingClient";
import { Providers } from "../providers";

export const metadata: Metadata = {
  title: "최후의 현장 랭킹 | YK건기 Games",
};

export default async function RankingPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return (
    <Providers>
      <RankingClient />
    </Providers>
  );
}
