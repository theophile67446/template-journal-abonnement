export const dynamic = "force-dynamic";
export const revalidate = 0;

import ArchiveDetail from "@/src-pages/ArchiveDetail";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <ArchiveDetail slug={slug} />;
}
