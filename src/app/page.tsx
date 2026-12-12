import { BRAND } from "@/lib/config";
export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div><h1 className="text-5xl font-extrabold">{BRAND.name}</h1>
      <p className="mt-3 text-muted">امسح رمز الطلب من شاشة الكاشير لتتبّع طلبك.</p></div>
    </main>
  );
}
