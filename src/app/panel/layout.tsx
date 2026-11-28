import { requireUser } from "@/modules/accounts/session";
import { PanelNav } from "@/components/PanelNav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-6 sm:grid-cols-[190px_1fr]">
      <aside className="min-w-0">
        <PanelNav />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
