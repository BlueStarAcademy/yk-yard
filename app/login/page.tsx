import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/src/components/LoginForm";
import { auth } from "@/src/lib/auth";
import { Providers } from "../providers";

export const metadata: Metadata = {
  title: "YK건기 최후의 현장(TD) | YK건기 Games",
  description: "장비를 지키며 기지를 방어하는 YK건기 최후의 현장(TD)",
};

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/yard");
  return (
    <Providers>
      <LoginForm />
    </Providers>
  );
}
