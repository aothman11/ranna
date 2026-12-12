import { cookies } from "next/headers";
import { OWNER_COOKIE } from "@/lib/auth";
import { json } from "@/lib/staff";
export async function POST() { (await cookies()).delete(OWNER_COOKIE); return json({ ok: true }); }
