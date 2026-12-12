import { cookies } from "next/headers";
import { checkSession, SESSION_COOKIE } from "./auth";
import { getStore, type Cafe } from "./store";

export async function staffCafe(slug: string): Promise<Cafe | null> {
  const cafe = await getStore().getCafeBySlug(slug);
  if (!cafe) return null;
  const c = (await cookies()).get(SESSION_COOKIE)?.value;
  return checkSession(c, cafe.id) ? cafe : null;
}
export const json = (d: unknown, status = 200) => Response.json(d, { status, headers: { "Cache-Control": "no-store" } });
