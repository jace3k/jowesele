import { Download, Settings } from "lucide-react";
import Link from "next/link";
import { adminButton } from "@/components/admin/controls";
import { CopyButton } from "@/components/admin/invitations/copy-button";
import { Button } from "@/components/ui/button";
import { pl } from "@/content/pl";
import { qrSvg } from "@/lib/qr";

const t = pl.admin.photos.qr;

/** The shared table QR, ready to print on table cards. */
export async function TableQrCard({ url }: { url: string }) {
  const svg = await qrSvg(url);
  return (
    <section
      aria-labelledby="table-qr-title"
      className="space-y-3 rounded-xl border bg-card p-4 shadow-xs"
    >
      <h2 id="table-qr-title" className="text-lg font-semibold">
        {t.title}
      </h2>
      <p className="text-sm text-muted-foreground">{t.body}</p>
      <div
        role="img"
        aria-label={t.alt}
        className="mx-auto w-48 rounded-lg bg-white p-1 [&_svg]:h-auto [&_svg]:w-full"
        // Generated locally by the qrcode package from our own URL.
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <p className="text-center font-mono text-xs break-all text-muted-foreground">
        {url}
      </p>
      <div className="flex flex-col gap-2">
        <Button asChild variant="outline" className={adminButton}>
          <a href="/admin/zdjecia/qr.png" download>
            <Download aria-hidden />
            {t.download}
          </a>
        </Button>
        <CopyButton value={url} label={t.copy} className={adminButton} />
        <Button asChild variant="ghost" className={adminButton}>
          <Link href="/admin/ustawienia">
            <Settings aria-hidden />
            {t.manage}
          </Link>
        </Button>
      </div>
    </section>
  );
}
