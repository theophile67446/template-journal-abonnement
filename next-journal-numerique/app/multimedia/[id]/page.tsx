export const dynamic = "force-dynamic";
export const revalidate = 0;

import MultimediaDetail from "@/src-pages/MultimediaDetail";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <MultimediaDetail documentId={id} />;
}
