import { LoginForm } from "@/src/components/LoginForm";
import { Providers } from "../providers";

export default function LoginPage() {
  return (
    <Providers>
      <LoginForm />
    </Providers>
  );
}
