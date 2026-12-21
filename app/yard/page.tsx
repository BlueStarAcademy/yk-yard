import { redirect } from "next/navigation";
import { auth } from "@/src/lib/auth";
import { YardClient } from "@/src/components/YardClient";
import { Providers } from "../providers";

export default async function YardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return (
    <Providers>
      <YardClient nickname={session.user.nickname} />
    </Providers>
  );
}
