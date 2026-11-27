import AdminHeader from "@/components/AdminHeader";
import GouvernementFonctionForm from "../../GouvernementFonctionForm";

export default function NouvelleFonctionPage() {
  return (
    <>
      <AdminHeader title="Nouvelle fonction" subtitle="Gouvernement" />
      <div className="flex-1 p-8 bg-gray-50"><GouvernementFonctionForm /></div>
    </>
  );
}
