import AdminHeader from "@/components/AdminHeader";
import CollectionForm from "../../CollectionForm";

export default function NouvelleCollectionPage() {
  return (
    <>
      <AdminHeader title="Nouvelle collection" subtitle="Archives" />
      <div className="flex-1 p-6 bg-gray-50">
        <CollectionForm />
      </div>
    </>
  );
}
