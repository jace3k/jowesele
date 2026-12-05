import Link from "next/link";
import { GuestNav } from "@/components/guest/guest-nav";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { pl } from "@/content/pl";

export default function GuestLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <ServiceWorkerRegister />
      <GuestNav />
      <main className="flex-1">{children}</main>
      <footer className="p-6 text-center text-sm text-muted-foreground">
        <Link href="/prywatnosc" className="underline">
          {pl.nav.privacy}
        </Link>
      </footer>
    </>
  );
}
