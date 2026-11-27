export const dynamic = "force-dynamic";
export const revalidate = 0;

import Component from "@/src-pages/PersonalityDetail";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Component key={id} />;
}
