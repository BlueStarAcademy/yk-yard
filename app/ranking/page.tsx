import { redirect } from "next/navigation";
import { auth } from "@/src/lib/auth";
import { RankingClient } from "@/src/components/RankingClient";
import { Providers } from "../providers";

export default async function RankingPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return (
    <Providers>
      <RankingClient />
    </Providers>
  );
}
