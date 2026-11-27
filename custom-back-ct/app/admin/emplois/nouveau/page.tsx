import AdminHeader from "@/components/AdminHeader";
import JobForm from "../JobForm";
export default function Page() {
  return (<><AdminHeader title="Nouvelle offre d'emploi" /><div className="flex-1 p-8 bg-gray-50"><JobForm /></div></>);
}
