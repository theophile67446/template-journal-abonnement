import { redirect } from "next/navigation";

export default function ProgrammeesPage() {
  redirect("/admin/actualite-chaude/breaking-news?filter=scheduled");
}
