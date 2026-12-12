import { Cup } from "@/components/Art";
import LangToggle from "@/components/LangToggle";
import { getT } from "@/lib/lang";
import HomeForm from "./HomeForm";
export default async function Home() {
  const { t } = await getT();
  return (
    <main className="relative grid min-h-dvh place-items-center p-6 text-center">
      <LangToggle className="absolute end-3 top-3" />
      <div><div className="float"><Cup className="mx-auto size-32" /></div>
      <h1 className="fade-up mt-4 text-6xl font-extrabold">{t.brand}</h1>
      <p className="fade-up-2 mt-3 text-muted">{t.customerNote}</p>
      <HomeForm /></div>
    </main>
  );
}
