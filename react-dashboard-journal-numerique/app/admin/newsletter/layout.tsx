import AdminHeader from "@/components/AdminHeader";
import NewsletterTabs from "./NewsletterTabs";

export default function NewsletterLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AdminHeader title="Newsletter" />
      <NewsletterTabs />
      {children}
    </>
  );
}
