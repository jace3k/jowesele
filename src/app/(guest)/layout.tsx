import { MAIN_ID, SiteMenu } from "@/components/guest/site-menu";
import { ServiceWorkerRegister } from "@/components/sw-register";

export default function GuestLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <ServiceWorkerRegister />
      <SiteMenu />
      <main id={MAIN_ID} className="flex-1">
        {children}
      </main>
    </>
  );
}
