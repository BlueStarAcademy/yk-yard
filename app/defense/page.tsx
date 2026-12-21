import { redirect } from "next/navigation";
import { auth } from "@/src/lib/auth";
import { DefenseClient } from "@/src/components/DefenseClient";
import { Providers } from "../providers";

export default async function DefensePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return (
    <Providers>
      <DefenseClient />
    </Providers>
  );
}
