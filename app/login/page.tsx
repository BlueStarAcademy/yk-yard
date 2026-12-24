import { redirect } from "next/navigation";
import { LoginForm } from "@/src/components/LoginForm";
import { auth } from "@/src/lib/auth";
import { Providers } from "../providers";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/yard");
  return (
    <Providers>
      <LoginForm />
    </Providers>
  );
}
