import AdminHeader from "@/components/AdminHeader";
import RubricForm from "../RubricForm";

export default function NouvelleRubriquePage() {
  return (
    <>
      <AdminHeader title="Nouvelle rubrique" />
      <div className="flex-1 p-8 bg-gray-50"><RubricForm /></div>
    </>
  );
}
