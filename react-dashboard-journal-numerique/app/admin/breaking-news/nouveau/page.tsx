import { permanentRedirect } from "next/navigation";

export default function LegacyBreakingNewsNewRedirect() {
  permanentRedirect("/admin/actualite-chaude/breaking-news/nouveau");
}
