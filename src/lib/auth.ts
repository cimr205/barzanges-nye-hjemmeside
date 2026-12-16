import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash } from "node:crypto";
import { createToken, verifyToken } from "./session";

export const COOKIE = "emka_admin";

/** Hemmelighed til at signere sessioner. ADMIN_SECRET, ellers afledt af ADMIN_PASSWORD. */
function secret(): string {
  const s = process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD;
  return s ? createHash("sha256").update(`emka:${s}`).digest("hex") : "";
}

export function adminConfigured(): boolean {
  return !!process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 10;
}

export async function isAdmin(): Promise<boolean> {
  // Læs cookies FØR noget andet, så siden altid renderes ved forespørgsel og aldrig bages ind ved build
  const token = (await cookies()).get(COOKIE)?.value;
  if (!adminConfigured()) return false;
  return verifyToken(token, secret());
}

/** Kaldes øverst i hver admin-side og hver admin-server-action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function startSession(): Promise<void> {
  (await cookies()).set(COOKIE, createToken(secret()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 86_400,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "ukendt";
}
