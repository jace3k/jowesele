"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { adminButton, adminControl } from "@/components/admin/controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pl } from "@/content/pl";
import { authClient } from "@/lib/auth/client";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      action={(form) =>
        startTransition(async () => {
          setError(null);
          const { error } = await authClient.signIn.email({
            email: String(form.get("email")),
            password: String(form.get("password")),
          });
          if (error)
            setError(
              error.status === 429
                ? pl.invitation.tooManyAttempts
                : pl.admin.loginFailed,
            );
          else router.replace("/admin");
        })
      }
    >
      <div className="space-y-2">
        <Label htmlFor="email">{pl.admin.email}</Label>
        <Input
          className={adminControl}
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">{pl.admin.password}</Label>
        <Input
          className={adminControl}
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        className={`${adminButton} w-full`}
        disabled={pending}
      >
        {pending ? pl.common.loading : pl.admin.login}
      </Button>
    </form>
  );
}
