import { redirect } from "next/navigation";
import { auth } from "@/src/lib/auth";
import { YardMapPreviewClient } from "@/src/components/YardMapPreviewClient";
import { Providers } from "../../providers";

export default async function YardMapsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return (
    <Providers>
      <YardMapPreviewClient />
    </Providers>
  );
}
