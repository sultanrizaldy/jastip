import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin/session";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin(["owner", "editor", "cashier"]);
  return (
    <AdminShell user={{ displayName: session.displayName, role: session.role }}>
      {children}
    </AdminShell>
  );
}
