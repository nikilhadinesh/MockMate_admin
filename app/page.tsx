import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  const authed = await isAdminAuthenticated();
  if (authed) redirect("/dashboard");

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold">MockMate Admin</h1>
          <p className="text-slate-400 text-sm mt-1">Sign in to manage MockMate</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
