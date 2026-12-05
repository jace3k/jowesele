"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import { authClient } from "@/lib/auth/client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <Button
      variant="link"
      size="sm"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/admin/login");
      }}
    >
      {pl.admin.logout}
    </Button>
  );
}
