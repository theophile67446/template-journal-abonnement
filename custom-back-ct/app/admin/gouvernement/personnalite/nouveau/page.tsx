import AdminHeader from "@/components/AdminHeader";
import GouvernementPersonaliteForm from "../../GouvernementPersonaliteForm";

export default function NouvellePersonnalitePage() {
  return (
    <>
      <AdminHeader title="Nouvelle personnalité" subtitle="Gouvernement" />
      <div className="flex-1 p-8 bg-gray-50"><GouvernementPersonaliteForm /></div>
    </>
  );
}
