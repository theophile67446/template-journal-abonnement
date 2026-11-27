import { useState } from "react";
import { 
  Briefcase, Search, Filter, Calendar, MapPin, 
  Building2, ArrowRight, Clock, ChevronRight, 
  Bookmark, GraduationCap, DollarSign, 
  Timer, Users, CheckCircle2 
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "wouter";

/**
 * PAGE OFFRES D'EMPLOI — Cameroon Tribune
 * Section dédiée au recrutement et aux opportunités de carrière.
 */

import { MOCK_JOBS, Job } from "@/lib/jobData";

export default function Jobs() {
  const [activeTab, setActiveTab] = useState<"all" | "fulltime" | "intern">("all");
  const [search, setSearch] = useState("");

  const filtered = MOCK_JOBS.filter(j => {
    const matchesSearch = j.title.toLowerCase().includes(search.toLowerCase()) || 
                          j.company.toLowerCase().includes(search.toLowerCase()) ||
                          j.sector.toLowerCase().includes(search.toLowerCase());
    
    if (activeTab === "fulltime") return matchesSearch && j.type === "CDI";
    if (activeTab === "intern") return matchesSearch && j.type === "Stage";
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      <main>
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-[#1D2939] to-[#0A8A43] text-white py-12 lg:py-20 relative overflow-hidden">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-white rounded-full -translate-y-1/2 blur-3xl" />
          </div>

          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
            <nav className="flex items-center gap-2 text-xs text-green-100 mb-6">
              <Link href="/" className="hover:text-white transition-colors">Accueil</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="font-bold text-white uppercase tracking-wider">Offres d'emploi</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7">
                <h1 className="text-4xl lg:text-6xl font-black mb-6 leading-tight" style={{ fontFamily: "'Merriweather', serif" }}>
                  Boostez votre carrière <br />avec Cameroon Tribune
                </h1>
                <p className="text-xl text-green-50 mb-8 leading-relaxed opacity-90">
                  Découvrez les meilleures opportunités professionnelles dans les secteurs public et privé au Cameroun.
                </p>

                {/* Search Bar */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1 group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#667085] group-focus-within:text-[#0A8A43] transition-colors" />
                    <input 
                      type="text" 
                      placeholder="Poste, entreprise, mots-clés..." 
                      className="w-full pl-12 pr-4 py-4 bg-white text-[#1D2939] rounded-xl shadow-xl focus:outline-none focus:ring-2 focus:ring-[#E8C21A] text-sm"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <button className="px-8 py-4 bg-[#F21F26] hover:bg-[#C9171D] text-white font-black rounded-xl shadow-xl transition-all hover:scale-105 active:scale-95">
                    Trouver un emploi
                  </button>
                </div>
                
                <div className="mt-6 flex flex-wrap gap-2">
                  <span className="text-xs text-green-100">Tendances :</span>
                  {["Digital", "Audit", "Ingénierie", "Marketing", "Santé"].map(tag => (
                    <button key={tag} className="text-xs px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded-full transition-colors">
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div className="hidden lg:block lg:col-span-5">
                <div className="bg-white/5 backdrop-blur-md rounded-3xl p-8 border border-white/10 shadow-2xl">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 bg-[#E8C21A] rounded-full flex items-center justify-center text-[#1D2939]">
                      <Users className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white">Recruteurs ?</h4>
                      <p className="text-xs text-green-100">Diffusez vos offres sur notre portail.</p>
                    </div>
                  </div>
                  <Link href="/recruteur" className="block">
                    <button className="w-full py-3 bg-white text-[#0A8A43] font-bold rounded-xl hover:bg-green-50 transition-all mb-3">
                      Espace Recruteur
                    </button>
                  </Link>
                  <p className="text-center text-[10px] text-green-200 uppercase tracking-widest">+ 500 entreprises nous font confiance</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Content Section */}
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-12 pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Filter Sidebar */}
            <aside className="lg:col-span-3 space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
                <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-6 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-[#0A8A43]" />
                  Ajuster ma recherche
                </h3>

                <div className="space-y-6">
                  <div>
                    <label className="text-[10px] font-bold text-[#667085] uppercase tracking-widest mb-3 block">Type de contrat</label>
                    <div className="space-y-2">
                      {["CDI", "CDD", "Stage", "Freelance"].map(type => (
                        <label key={type} className="flex items-center gap-3 cursor-pointer group">
                          <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-[#0A8A43] focus:ring-[#0A8A43]" />
                          <span className="text-sm text-[#475467] group-hover:text-[#1D2939] transition-colors font-medium">{type}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <label className="text-[10px] font-bold text-[#667085] uppercase tracking-widest mb-3 block">Région</label>
                    <select className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] font-medium">
                      <option>Toutes les régions</option>
                      <option>Centre (Yaoundé)</option>
                      <option>Littoral (Douala)</option>
                      <option>Ouest</option>
                      <option>Adamaoua</option>
                    </select>
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <label className="text-[10px] font-bold text-[#667085] uppercase tracking-widest mb-3 block">Niveau d'expérience</label>
                    <div className="space-y-2">
                       {["Junior (0-2 ans)", "Confirmé (3-5 ans)", "Senior (5-10 ans)", "Expert (10+ ans)"].map(exp => (
                        <label key={exp} className="flex items-center gap-3 cursor-pointer group">
                          <input type="radio" name="exp" className="w-4 h-4 text-[#0A8A43] focus:ring-[#0A8A43] border-gray-300" />
                          <span className="text-sm text-[#475467] group-hover:text-[#1D2939] transition-colors">{exp}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* Jobs List */}
            <div className="lg:col-span-9 space-y-8">
              {/* Header List */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-black text-[#1D2939]">{filtered.length} Offres disponibles</h2>
                  <p className="text-sm text-[#667085]">Mises à jour il y a 2 heures</p>
                </div>
                <div className="flex items-center gap-2 bg-white p-1 rounded-xl shadow-sm border border-gray-100">
                  <button
                    onClick={() => setActiveTab("all")}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === "all" ? "bg-[#1D2939] text-white" : "text-[#667085]"}`}
                  >
                    Toutes
                  </button>
                  <button
                    onClick={() => setActiveTab("fulltime")}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === "fulltime" ? "bg-[#1D2939] text-white" : "text-[#667085]"}`}
                  >
                    CDI / CDD
                  </button>
                  <button
                    onClick={() => setActiveTab("intern")}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === "intern" ? "bg-[#1D2939] text-white" : "text-[#667085]"}`}
                  >
                    Stages
                  </button>
                </div>
              </div>

              {/* Jobs Grid */}
              <div className="grid grid-cols-1 gap-4">
                {filtered.map(job => (
                  <div key={job.id} className="bg-white rounded-3xl p-6 lg:p-8 border border-gray-100 shadow-sm hover:shadow-xl hover:border-[#0A8A43]/20 transition-all group relative overflow-hidden">
                    {/* Featured Stripe */}
                    {job.featured && (
                      <div className="absolute top-0 left-0 w-2 h-full bg-[#E8C21A]" />
                    )}

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-4">
                          <span className="px-3 py-1 bg-[#F0FFF4] text-[#0A8A43] text-[10px] font-black rounded-lg uppercase tracking-widest border border-green-100">
                            {job.type}
                          </span>
                          <span className="text-[10px] text-[#667085] flex items-center gap-1 uppercase tracking-widest font-bold">
                            <Clock className="w-3.5 h-3.5" /> Publié le {job.publishDate}
                          </span>
                          {job.featured && (
                            <span className="flex items-center gap-1 text-[10px] font-black text-[#B8960A] uppercase tracking-widest">
                              <CheckCircle2 className="w-3.5 h-3.5" /> En vedette
                            </span>
                          )}
                        </div>

                        <h3 className="text-2xl font-black text-[#1D2939] mb-3 group-hover:text-[#0A8A43] transition-colors leading-tight">
                          {job.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-y-2 gap-x-6">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-[#667085] group-hover:bg-green-50 group-hover:text-[#0A8A43] transition-colors">
                              <Building2 className="w-4 h-4" />
                            </div>
                            <span className="text-sm font-bold text-[#475467]">{job.company}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-[#667085]" />
                            <span className="text-sm text-[#667085] font-medium">{job.location}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <GraduationCap className="w-4 h-4 text-[#667085]" />
                            <span className="text-sm text-[#667085] font-medium">{job.experience}</span>
                          </div>
                          {job.salary && (
                            <div className="flex items-center gap-2">
                              <DollarSign className="w-4 h-4 text-[#667085]" />
                              <span className="text-sm text-[#667085] font-medium">{job.salary}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-row lg:flex-col items-center lg:items-end gap-3 pt-6 lg:pt-0 border-t lg:border-t-0 border-gray-50">
                        <Link href={`/emplois/${job.id}`} className="flex-1 lg:w-40">
                          <button className="w-full py-3 bg-[#1D2939] hover:bg-[#066833] text-white font-bold rounded-xl transition-all shadow-md active:scale-95">
                            Détails
                          </button>
                        </Link>
                        <button className="p-3 bg-gray-50 hover:bg-gray-100 text-[#667085] rounded-xl transition-colors">
                          <Bookmark className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-6 pt-6 border-t border-gray-50 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#475467] uppercase tracking-widest">{job.sector}</span>
                      <p className="text-xs text-[#F21F26] font-black uppercase tracking-widest">Limite : {job.deadline}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Load More */}
              <button className="w-full py-4 border-2 border-dashed border-gray-200 rounded-3xl text-sm font-bold text-[#667085] hover:border-[#0A8A43]/30 hover:text-[#0A8A43] transition-all flex items-center justify-center gap-2 group">
                Charger plus d'offres <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
