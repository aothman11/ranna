import QRCode from "qrcode";
import { headers } from "next/headers";
import { getStore } from "@/lib/store";
import { notFound } from "next/navigation";
import { getT } from "@/lib/lang";
import { Mark } from "@/components/Art";

export default async function Page({ params }: { params: Promise<{ cafe: string }> }) {
  const { cafe: slug } = await params;
  const cafe = await getStore().getCafeBySlug(slug);
  if (!cafe) notFound();
  const { t } = await getT();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  const url = `${proto}://${host}/c/${slug}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 2, width: 360 });
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center print:p-0"><div className="sadu-edge fixed inset-x-0 top-0 print:hidden" aria-hidden="true" />
      <div>
        <Mark className="mx-auto size-16" /><h1 className="font-display text-4xl font-bold">{t.brand}</h1>
        <p className="mt-1 text-lg">{t.scanToTrack}</p>
        <div className="mx-auto my-4 w-80 bg-white" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="text-sm text-muted" dir="ltr">{url}</p>
        <p className="mt-1 text-sm text-muted">{t.enterAfter}</p>
        <button className="btn mt-6 print:hidden" id="p">{t.print}</button>
        <script dangerouslySetInnerHTML={{ __html: "document.getElementById('p').onclick=()=>print()" }} />
      </div>
    </main>
  );
}
