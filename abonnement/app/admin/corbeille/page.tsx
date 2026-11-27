import { Metadata } from "next";
import { Suspense } from "react";
import AdminTrash from "@/components/pages/admin/AdminTrash";

export const metadata: Metadata = {
  title: "Corbeille unifiée - Administration",
  description: "Gérez les éléments supprimés (abonnés et éditions) avant leur suppression définitive.",
};

export default function TrashPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground italic">Chargement de la corbeille...</div>}>
      <AdminTrash />
    </Suspense>
  );
}
