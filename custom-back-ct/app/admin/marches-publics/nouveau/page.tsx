import AdminHeader from "@/components/AdminHeader";
import TenderForm from "../TenderForm";
export default function Page() {
  return (<><AdminHeader title="Nouvel appel d'offres" /><div className="flex-1 p-8 bg-gray-50"><TenderForm /></div></>);
}
