import { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, Home } from "lucide-react";

export const metadata: Metadata = {
  title: "Page non trouvée - Cameroon Tribune",
  description: "La page que vous recherchez n'existe pas.",
};

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="w-full max-w-lg mx-4 bg-white/80 backdrop-blur-sm rounded-xl shadow-lg p-8 text-center">
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="absolute inset-0 bg-red-100 rounded-full animate-pulse" />
            <AlertCircle className="relative h-16 w-16 text-red-500" />
          </div>
        </div>

        <h1 className="text-4xl font-bold text-slate-900 mb-2">404</h1>

        <h2 className="text-xl font-semibold text-slate-700 mb-4">
          Page non trouvée
        </h2>

        <p className="text-slate-600 mb-8 leading-relaxed">
          Désolé, la page que vous recherchez n&apos;existe pas.
          <br />
          Elle a peut-être été déplacée ou supprimée.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center bg-ct-green hover:bg-ct-green-light text-white px-6 py-2.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg font-medium"
          >
            <Home className="w-4 h-4 mr-2" />
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
