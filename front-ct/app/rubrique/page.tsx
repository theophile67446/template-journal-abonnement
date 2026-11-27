import Component from "@/src-pages/Rubrique";

export const dynamic = "force-dynamic";
export const revalidate = 60;

export default function RubriqueIndexPage() {
  // Generic entry; client component will detect slug or default
  return <Component />;
}
