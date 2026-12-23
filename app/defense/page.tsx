import { redirect } from "next/navigation";
import { auth } from "@/src/lib/auth";
import { DefenseClient } from "@/src/components/DefenseClient";
import { isDefenseDifficulty } from "@/src/lib/defense";
import { Providers } from "../providers";

export default async function DefensePage({
  searchParams,
}: {
  searchParams: Promise<{ difficulty?: string | string[] }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const raw = (await searchParams).difficulty;
  const difficulty = Array.isArray(raw) ? raw[0] : raw;
  if (!difficulty || !isDefenseDifficulty(difficulty)) redirect("/yard");
  return (
    <Providers>
      <DefenseClient difficulty={difficulty} />
    </Providers>
  );
}
