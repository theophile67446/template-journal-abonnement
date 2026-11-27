import AdminHeader from "@/components/AdminHeader";
import PageInstForm from "../PageInstForm";

export default function NouvellePageInstPage() {
  return (
    <>
      <AdminHeader title="Nouvelle page institutionnelle" subtitle="Créer une page d'information" />
      <div className="flex-1 p-8 bg-gray-50">
        <PageInstForm />
      </div>
    </>
  );
}
