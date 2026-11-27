import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Hammer } from "lucide-react";

export default function AnnoncesLegales() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <main className="py-20 text-center">
        <Hammer className="w-16 h-16 text-[#0A8A43] mx-auto mb-6" />
        <h1 className="text-3xl font-bold mb-4">Annonces Légales</h1>
        <p className="text-gray-500">Cette section est en cours de développement.</p>
      </main>
      <Footer />
    </div>
  );
}
