import { useState } from "react";
import { 
  FileText, Search, Filter, Calendar, MapPin, 
  Building2, ArrowRight, Download, Clock, 
  ChevronRight, CheckCircle2, AlertCircle 
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "wouter";

/**
 * PAGE APPELS D'OFFRES — Cameroon Tribune
 * Section dédiée aux annonces légales, marchés publics et appels à manifestation d'intérêt.
 */

interface Tender {
  id: string;
  reference: string;
  title: string;
  organization: string;
  category: "Construction" | "Fournitures" | "Services" | "Audit";
  publishDate: string;
  deadline: string;
  location: string;
  status: "Ouvert" | "En évaluation" | "Attribué" | "Clos";
  description: string;
}

const MOCK_TENDERS: Tender[] = [
  {
    id: "AO-2026-001",
    reference: "N° 012/AONO/MINTP/CIPM/2026",
    title: "Travaux de réhabilitation de la route nationale N°3 : Tronçon Édéa-Douala",
    organization: "Ministère des Travaux Publics",
    category: "Construction",
    publishDate: "20 Mar 2026",
    deadline: "15 Avr 2026",
    location: "Région du Littoral",
    status: "Ouvert",
    description: "Le présent Appel d'Offres National Ouvert a pour objet l'exécution des travaux de réhabilitation de la chaussée et des ouvrages d'art sur le tronçon Édéa-Douala."
  },
  {
    id: "AO-2026-002",
    reference: "N° 045/AONO/MINEE/2026",
    title: "Fourniture et installation de kits solaires dans 50 localités rurales",
    organization: "Ministère de l'Eau et de l'Énergie",
    category: "Fournitures",
    publishDate: "18 Mar 2026",
    deadline: "10 Avr 2026",
    location: "Multizones (Extrême-Nord, Nord, Adamaoua)",
    status: "Ouvert",
    description: "Acquisition, transport et installation de systèmes photovoltaïques complets pour l'électrification de centres de santé et d'écoles rurales."
  },
  {
    id: "AO-2026-003",
    reference: "N° 008/ASMI/SONARA/2026",
    title: "Audit technique et financier des unités de raffinage Phase 1",
    organization: "SONARA",
    category: "Audit",
    publishDate: "15 Mar 2026",
    deadline: "05 Avr 2026",
    location: "Limbe",
    status: "Ouvert",
    description: "Prestations intellectuelles pour l'évaluation de l'état des actifs et de la performance financière de l'entreprise avant restructuration."
  },
  {
    id: "AO-2026-004",
    reference: "N° 022/AONO/CUD/2026",
    title: "Entretien des espaces verts et jardins publics de la ville de Douala",
    organization: "Communauté Urbaine de Douala",
    category: "Services",
    publishDate: "12 Mar 2026",
    deadline: "30 Mar 2026",
    location: "Douala",
    status: "En évaluation",
    description: "Maintenance paysagère, tonte, élagage et fleurissement des principaux axes et parcs de la métropole économique."
  },
  {
    id: "AO-2026-005",
    reference: "N° 015/AONO/MINESUP/2026",
    title: "Construction d'un bloc pédagogique à l'Université de Bertoua",
    organization: "Ministère de l'Enseignement Supérieur",
    category: "Construction",
    publishDate: "10 Mar 2026",
    deadline: "31 Mar 2026",
    location: "Bertoua",
    status: "Ouvert",
    description: "Construction d'un bâtiment R+2 comprenant 10 salles de cours, 2 laboratoires et des bureaux administratifs."
  }
];

export default function Tenders() {
  const [activeTab, setActiveTab] = useState<"all" | "open" | "eval">("all");
  const [search, setSearch] = useState("");

  const filtered = MOCK_TENDERS.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) || 
                          t.organization.toLowerCase().includes(search.toLowerCase()) ||
                          t.reference.toLowerCase().includes(search.toLowerCase());
    
    if (activeTab === "open") return matchesSearch && t.status === "Ouvert";
    if (activeTab === "eval") return matchesSearch && t.status === "En évaluation";
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      <main>
        {/* Hero Section */}
        <section className="bg-[#066833] text-white py-12 lg:py-16 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-green-500 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl" />
          </div>

          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
            <nav className="flex items-center gap-2 text-xs text-green-200 mb-6">
              <Link href="/" className="hover:text-white transition-colors">Accueil</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="font-bold text-white uppercase tracking-wider">Appels d'offres</span>
            </nav>

            <div className="max-w-3xl">
              <h1 className="text-4xl lg:text-5xl font-black mb-4 leading-tight" style={{ fontFamily: "'Merriweather', serif" }}>
                Appels d'Offres & Marchés Publics
              </h1>
              <p className="text-xl text-green-50 text-medium mb-8 leading-relaxed opacity-90">
                Retrouvez toutes les opportunités d'affaires, annonces légales et avis de recrutement de prestataires au Cameroun.
              </p>

              {/* Search Bar */}
              <div className="relative max-w-xl group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-green-700 group-focus-within:text-[#F21F26] transition-colors" />
                <input 
                  type="text" 
                  placeholder="Rechercher par titre, ministère ou référence..." 
                  className="w-full pl-12 pr-4 py-4 bg-white text-[#1D2939] rounded-xl shadow-xl focus:outline-none focus:ring-2 focus:ring-[#E8C21A] text-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Content Section */}
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 -mt-8 pb-20 relative z-20">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar Filters */}
            <aside className="lg:col-span-1 space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-5 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-[#0A8A43]" />
                  Filtres
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-[#667085] uppercase tracking-widest mb-2 block">Catégorie</label>
                    <div className="space-y-2">
                      {["Construction", "Fournitures", "Services", "Audit"].map(cat => (
                        <label key={cat} className="flex items-center gap-2 cursor-pointer group">
                          <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-[#0A8A43] focus:ring-[#0A8A43]" />
                          <span className="text-sm text-[#475467] group-hover:text-[#1D2939] transition-colors">{cat}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <label className="text-[10px] font-bold text-[#667085] uppercase tracking-widest mb-2 block">Région</label>
                    <select className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]">
                      <option>Toutes les régions</option>
                      <option>Adamaoua</option>
                      <option>Centre</option>
                      <option>Est</option>
                      <option>Extrême-Nord</option>
                      <option>Littoral</option>
                      <option>Nord</option>
                      <option>Nord-Ouest</option>
                      <option>Ouest</option>
                      <option>Sud</option>
                      <option>Sud-Ouest</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* PDF Newsletters */}
              <div className="bg-gradient-to-br from-[#1D2939] to-[#2d3a4a] rounded-2xl p-6 text-white overflow-hidden relative">
                <FileText className="absolute top-2 right-2 w-24 h-24 text-white/5 -rotate-12" />
                <h3 className="font-bold mb-2 relative">Bulletin des AO</h3>
                <p className="text-xs text-gray-300 mb-4 relative">Téléchargez la compilation hebdomadaire des appels d'offres en PDF.</p>
                <button className="w-full py-2.5 bg-[#F21F26] hover:bg-[#C9171D] text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2">
                  <Download className="w-3.5 h-3.5" /> Dossier Semaine 12
                </button>
              </div>
            </aside>

            {/* List Section */}
            <div className="lg:col-span-3 space-y-6">
              {/* Tabs */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl shadow-sm border border-gray-100 w-fit">
                {[
                  { id: "all", label: "Tous", count: MOCK_TENDERS.length },
                  { id: "open", label: "Ouverts", count: MOCK_TENDERS.filter(t => t.status === "Ouvert").length },
                  { id: "eval", label: "En évaluation", count: MOCK_TENDERS.filter(t => t.status === "En évaluation").length }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${
                      activeTab === tab.id 
                        ? "bg-[#0A8A43] text-white shadow-md" 
                        : "text-[#667085] hover:bg-gray-50"
                    }`}
                  >
                    {tab.label}
                    <span className={`text-[10px] px-1.5 rounded-full ${
                      activeTab === tab.id ? "bg-white/20 text-white" : "bg-gray-100 text-[#667085]"
                    }`}>{tab.count}</span>
                  </button>
                ))}
              </div>

              {/* Tenders List */}
              <div className="space-y-4">
                {filtered.map(tender => (
                  <div key={tender.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:border-[#E8C21A] transition-all group">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="px-2 py-0.5 bg-gray-100 text-[#475467] text-[10px] font-bold rounded uppercase tracking-wider">
                            {tender.reference}
                          </span>
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider flex items-center gap-1 ${
                            tender.status === "Ouvert" ? "bg-green-100 text-[#0A8A43]" : "bg-blue-100 text-blue-700"
                          }`}>
                            {tender.status === "Ouvert" ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            {tender.status}
                          </span>
                        </div>
                        <h2 className="text-xl font-bold text-[#1D2939] leading-tight group-hover:text-[#0A8A43] transition-colors mb-3">
                          {tender.title}
                        </h2>
                        <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-[#667085]">
                          <div className="flex items-center gap-1.5">
                            <Building2 className="w-4 h-4 text-[#0A8A43]" />
                            <span className="font-medium text-[#475467]">{tender.organization}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-[#0A8A43]" />
                            <span>{tender.location}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-4 h-4 text-[#0A8A43]" />
                            <span>Publié le {tender.publishDate}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-center md:items-end gap-2">
                        <div className={`p-4 rounded-xl text-center min-w-[120px] transition-colors ${
                          tender.status === "Ouvert" ? "bg-red-50" : "bg-gray-50"
                        }`}>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Date limite</p>
                          <p className={`text-sm font-black ${
                            tender.status === "Ouvert" ? "text-[#F21F26]" : "text-gray-500"
                          }`}>{tender.deadline}</p>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-[#475467] leading-relaxed line-clamp-2 mb-5">
                      {tender.description}
                    </p>

                    <div className="flex items-center justify-between pt-5 border-t border-gray-50">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#1D2939]">{tender.category}</span>
                      </div>
                      <Link 
                        href={`/article/annonces-legales`}
                        className="flex items-center gap-2 text-sm font-black text-[#0A8A43] hover:text-[#066833] transition-colors"
                      >
                        Voir les détails du dossier <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ))}

                {filtered.length === 0 && (
                  <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                    <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">Aucun résultat ne correspond à votre recherche.</p>
                    <button onClick={() => { setSearch(""); setActiveTab("all"); }} className="mt-4 text-[#0A8A43] font-bold hover:underline">
                      Réinitialiser les filtres
                    </button>
                  </div>
                )}
              </div>

              {/* Pagination */}
              <div className="pt-6 flex items-center justify-center gap-2">
                <button className="w-10 h-10 rounded-xl bg-[#0A8A43] text-white font-bold shadow-lg">1</button>
                <button className="w-10 h-10 rounded-xl bg-white text-[#475467] font-bold border border-gray-100 hover:bg-gray-50 transition-colors">2</button>
                <button className="w-10 h-10 rounded-xl bg-white text-[#475467] font-bold border border-gray-100 hover:bg-gray-50 transition-colors">3</button>
                <span className="mx-2 text-gray-400">...</span>
                <button className="px-4 h-10 rounded-xl bg-white text-[#475467] font-bold border border-gray-100 hover:bg-gray-50 transition-colors flex items-center gap-2">
                  Suivant <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
