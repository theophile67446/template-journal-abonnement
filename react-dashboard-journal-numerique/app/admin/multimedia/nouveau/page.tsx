import AdminHeader from "@/components/AdminHeader";
import MultimediaForm from "../MultimediaForm";
export default function Page() {
  return (<><AdminHeader title="Nouveau contenu multimédia" /><div className="flex-1 p-8 bg-gray-50"><MultimediaForm /></div></>);
}
