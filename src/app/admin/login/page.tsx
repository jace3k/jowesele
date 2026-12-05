import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { pl } from "@/content/pl";
import { getAdminSession } from "@/lib/auth/session";

export const metadata = { title: pl.admin.login };

export default async function AdminLoginPage() {
  if (await getAdminSession()) redirect("/admin");
  return (
    <main className="mx-auto w-full max-w-sm flex-1 space-y-6 p-6 pt-16">
      <h1 className="text-2xl font-semibold">{pl.admin.title}</h1>
      <LoginForm />
    </main>
  );
}
