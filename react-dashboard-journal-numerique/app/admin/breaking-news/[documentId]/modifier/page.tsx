import { permanentRedirect } from "next/navigation";

export default async function LegacyBreakingNewsEditRedirect({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = await params;
  permanentRedirect(`/admin/actualite-chaude/breaking-news/${documentId}/modifier`);
}
