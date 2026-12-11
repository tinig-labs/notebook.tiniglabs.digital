import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { Ban, Undo2 } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/session";
import { NOINDEX } from "@/lib/constants";
import { Badge, Button, Card, Input, PageHeader } from "@/components/ui";
import { block, unblock } from "./actions";

export const metadata: Metadata = { title: "Admin", robots: NOINDEX };

const fmt = (d: Date) => d.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });

export default async function AdminPage() {
  await requireAdmin();
  const blocked = await db().select().from(schema.blocklist).orderBy(desc(schema.blocklist.blockedAt));

  return (
    <div className="space-y-10">
      <PageHeader title="Access">
        <Badge>{blocked.length} blocked</Badge>
      </PageHeader>

      <Card className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Block an email</h2>
          <p className="text-sm text-muted">
            The beta is open: anyone can sign up. A blocked email can&apos;t get a sign-in code, and its sessions stop working at once.
          </p>
        </div>
        <form action={block} className="flex flex-col gap-2 sm:flex-row">
          <Input name="email" type="email" placeholder="someone@example.com" required />
          <Button type="submit" variant="danger" className="h-12">
            <Ban size={18} aria-hidden="true" /> Block
          </Button>
        </form>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Blocked</h2>
        {blocked.length === 0 && <p className="text-muted">Nobody is blocked.</p>}
        {blocked.length > 0 && (
          <ul className="divide-y divide-border rounded-panel bg-card ring-1 ring-inset ring-border">
            {blocked.map((b) => (
              <li key={b.email} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="min-w-0 truncate">
                  {b.email} <span className="text-sm text-muted">· {fmt(b.blockedAt)}</span>
                </span>
                <form action={unblock}>
                  <input type="hidden" name="email" value={b.email} />
                  <Button type="submit" variant="secondary" aria-label={`Unblock ${b.email}`}>
                    <Undo2 size={16} aria-hidden="true" /> Unblock
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
