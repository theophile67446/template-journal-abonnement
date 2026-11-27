import AdminHeader from "@/components/AdminHeader";
import GouvernementEvenementForm from "../../GouvernementEvenementForm";

export default function NouvelEvenementPage() {
  return (
    <>
      <AdminHeader title="Nouvel événement gouvernemental" subtitle="Gouvernement" />
      <div className="flex-1 p-8 bg-gray-50"><GouvernementEvenementForm /></div>
    </>
  );
}
