import AdminHeader from "@/components/AdminHeader";
import FactCheckForm from "../FactCheckForm";

export default function NouveauFactCheckPage() {
  return (
    <>
      <AdminHeader title="Nouveau fact-check" />
      <div className="flex-1 p-8 bg-gray-50"><FactCheckForm /></div>
    </>
  );
}
