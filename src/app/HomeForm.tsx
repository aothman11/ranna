"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { isSlug } from "@/lib/validate";

export default function HomeForm() {
  const { t } = useLang(); const router = useRouter(); const [code, setCode] = useState("");
  const slug = code.trim().toLowerCase();
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (isSlug(slug)) router.push(`/b/${slug}`); }} className="card fade-up-3 mx-auto mt-8 w-full max-w-xs p-4 text-start">
      <h2 className="mb-2 font-extrabold">{t.staffTitle}</h2>
      <div className="flex gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value)} dir="ltr" autoCapitalize="none" autoCorrect="off" placeholder={t.cafeCode} aria-label={t.cafeCode} className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-line bg-card px-3" />
        <button className="btn !min-h-12" disabled={!isSlug(slug)}>{t.goBtn}</button>
      </div>
    </form>
  );
}
