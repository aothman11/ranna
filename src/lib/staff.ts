import { cookies } from "next/headers";
import { checkOwnerSession, checkSession, OWNER_COOKIE, SESSION_COOKIE } from "./auth";
import { getStore, type Cafe } from "./store";

export async function staffCafe(slug: string): Promise<Cafe | null> {
  const cafe = await getStore().getCafeBySlug(slug);
  if (!cafe) return null;
  const jar = await cookies();
  // The platform owner may open any cafe's board and stats without its PIN.
  if (checkOwnerSession(jar.get(OWNER_COOKIE)?.value)) return cafe;
  if (cafe.settings?.paused) return null; // paused cafes: staff are locked out, the owner is not
  return checkSession(jar.get(SESSION_COOKIE)?.value, cafe) ? cafe : null;
}
export const json = (d: unknown, status = 200) => Response.json(d, { status, headers: { "Cache-Control": "no-store" } });

export async function ownerOk(): Promise<boolean> {
  return checkOwnerSession((await cookies()).get(OWNER_COOKIE)?.value);
}
