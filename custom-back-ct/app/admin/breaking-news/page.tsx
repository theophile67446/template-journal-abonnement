import { permanentRedirect } from "next/navigation";

export default function LegacyBreakingNewsRedirect() {
  permanentRedirect("/admin/actualite-chaude/breaking-news");
}
