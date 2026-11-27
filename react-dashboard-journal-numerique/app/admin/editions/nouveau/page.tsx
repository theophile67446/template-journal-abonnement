import AdminHeader from "@/components/AdminHeader";
import EditionForm from "../EditionForm";

export default function NouvelleEditionPage() {
  return (
    <>
      <AdminHeader title="Nouvelle édition PDF" />
      <div className="flex-1 p-8 bg-gray-50"><EditionForm /></div>
    </>
  );
}
