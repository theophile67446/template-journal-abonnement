import { redirect } from "next/navigation";

export default function HistoriquePage() {
  redirect("/admin/actualite-chaude/breaking-news?filter=history");
}
