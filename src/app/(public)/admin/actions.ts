"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/session";
import { isAdminEmail, normEmail } from "@/lib/access";
import { audit } from "@/lib/audit";

/** Blocks an email. Their sessions stop working on the next request (getCurrentUser checks). */
export async function block(form: FormData) {
  const admin = await requireAdmin();
  const email = normEmail(form.get("email"));
  if (!email || isAdminEmail(email)) return;
  await db().insert(schema.blocklist).values({ email, blockedBy: admin.email }).onConflictDoNothing();
  await audit(admin.id, "access_block", { detail: email });
  revalidatePath("/admin");
}

export async function unblock(form: FormData) {
  const admin = await requireAdmin();
  const email = normEmail(form.get("email"));
  if (!email) return;
  await db().delete(schema.blocklist).where(eq(schema.blocklist.email, email));
  await audit(admin.id, "access_unblock", { detail: email });
  revalidatePath("/admin");
}
