import { cookies } from "next/headers";
import { dict, LANG_COOKIE, type Lang } from "./i18n";
export async function getLang(): Promise<Lang> {
  return (await cookies()).get(LANG_COOKIE)?.value === "en" ? "en" : "ar";
}
export async function getT() { const lang = await getLang(); return { lang, t: dict[lang] }; }
