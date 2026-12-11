import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const normEmail = (e: unknown) => (typeof e === "string" ? e.trim().toLowerCase() : "");

export const adminEmails = () =>
  (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);

export const isAdminEmail = (email: string) => adminEmails().includes(normEmail(email));

/** Open beta: anyone can sign in unless an admin blocked the email. Admins can't be blocked. */
export async function isAllowed(email: string) {
  const e = normEmail(email);
  if (!e) return false;
  if (isAdminEmail(e)) return true;
  const [row] = await db().select({ email: schema.blocklist.email }).from(schema.blocklist).where(eq(schema.blocklist.email, e)).limit(1);
  return !row;
}
