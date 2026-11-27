import { requireSession } from "@/lib/require-session";
import { listEntries, UID } from "@/lib/strapi";
import AdminSidebar from "@/components/AdminSidebar";
import AdminAuthGuard from "@/components/AdminAuthGuard";

async function fetchBadgeCount(token: string, uid: string, params: Record<string, unknown> = {}): Promise<number> {
  try {
    const res = await listEntries(token, uid, { pageSize: 1, page: 1, ...params });
    return res?.pagination?.total ?? 0;
  } catch {
    return 0;
  }
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();

  // Badges sidebar - fetch en parallèle, silencieux si erreur
  const [pendingComments, activeBreakingNews] = await Promise.all([
    fetchBadgeCount(session.strapiToken, UID.comment, {
      "filters[isActive][$eq]": false,
    }),
    fetchBadgeCount(session.strapiToken, UID.breakingNews, {
      "filters[isActive][$eq]": true,
    }),
  ]);

  const badges: Record<string, number> = {};
  if (pendingComments > 0) badges["/admin/commentaires"] = pendingComments;
  if (activeBreakingNews > 0) {
    badges["/admin/actualite-chaude/breaking-news"] = activeBreakingNews;
  }

  return (
    <AdminAuthGuard>
      <div className="flex min-h-screen">
        <AdminSidebar
          firstname={session.firstname}
          email={session.email}
          badges={badges}
        />
        <main className="flex-1 ml-64 flex flex-col min-h-screen">{children}</main>
      </div>
    </AdminAuthGuard>
  );
}
