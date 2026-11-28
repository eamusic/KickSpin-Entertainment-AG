import { requireAdmin } from "@/modules/accounts/session";
import { AdminNav } from "@/components/AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-6 sm:grid-cols-[190px_1fr]">
      <aside className="min-w-0">
        <AdminNav />
      </aside>
      <main className="min-w-0">{children}</main>
    </div>
  );
}
