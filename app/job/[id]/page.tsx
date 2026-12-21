import { redirect } from "next/navigation";
import { auth } from "@/src/lib/auth";
import { isJobId } from "@/src/lib/balance";
import { JobClient } from "@/src/components/JobClient";
import { Providers } from "../../providers";

export default async function JobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { id } = await params;
  if (!isJobId(id)) redirect("/yard");
  return (
    <Providers>
      <JobClient jobId={id} />
    </Providers>
  );
}
