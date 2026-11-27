export const dynamic = "force-dynamic";
export const revalidate = 300;

import Component from "@/src-pages/PersonalityDetail";
import { getPersonalityDetailInitial } from "@/lib/strapi";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const data: any = await getPersonalityDetailInitial(id);
  const name =
    data.ctPersonality?.name ||
    (data.govCore?.personalities || []).find((p: any) => p.id === id)?.name ||
    "Personnalité";
  const avatarUrl = data.ctPersonality?.avatar?.url;
  return {
    title: `${name} | Cameroon Tribune`,
    description: `Découvrez le profil complet de ${name} : biographie, parcours gouvernemental, mandats, articles associés et actualité sur Cameroon Tribune.`,
    openGraph: avatarUrl
      ? {
          images: [
            avatarUrl.startsWith("http")
              ? avatarUrl
              : `${process.env.NEXT_PUBLIC_STRAPI_URL || "https://srv1603650.hstgr.cloud:1338"}${avatarUrl}`,
          ],
        }
      : undefined,
  };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const detailData = await getPersonalityDetailInitial(id);

  // Reconstruct a govBundle-like shape for the component (core personalities+functions + this person's mandates + events for lookups)
  const initialGovBundle = detailData.govCore
    ? {
        personalities: detailData.govCore.personalities,
        functions: detailData.govCore.functions,
        events: detailData.events,
        mandates: detailData.personalityMandates,
      }
    : null;

  return (
    <Component
      key={id}
      initialGovBundle={initialGovBundle}
      initialCtPersonality={detailData.ctPersonality}
      initialArticles={detailData.articles}
    />
  );
}
