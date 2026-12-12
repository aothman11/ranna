"use client";
import { useRouter } from "next/navigation";
import { LANG_COOKIE } from "@/lib/i18n";
import { useLang } from "./LangProvider";

export default function LangToggle({ className = "" }: { className?: string }) {
  const { lang, t } = useLang(); const router = useRouter();
  function toggle() {
    document.cookie = `${LANG_COOKIE}=${lang === "ar" ? "en" : "ar"}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }
  return <button onClick={toggle} aria-label={t.switchLabel} lang={lang === "ar" ? "en" : "ar"} className={`lang-toggle ${className}`}>{t.switchTo}</button>;
}
