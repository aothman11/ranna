"use client";
import { useLang } from "./LangProvider";
export default function Footer() { const { t } = useLang(); return <p className="py-6 text-center text-sm text-muted">{t.poweredBy}</p>; }
