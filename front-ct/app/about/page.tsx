import Component from "@/src-pages/About";

export const dynamic = "force-dynamic";
export const revalidate = 3600; // about page is mostly static

export default function AboutPage() {
  return <Component />;
}
