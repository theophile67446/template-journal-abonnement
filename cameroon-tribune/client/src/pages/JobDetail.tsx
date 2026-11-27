import { useState, useMemo } from "react";
import { 
  Briefcase, Calendar, MapPin, Building2, 
  ArrowLeft, Clock, Bookmark, GraduationCap, 
  DollarSign, CheckCircle2, Share2, Printer, 
  Mail, Send, FileText, Globe, AlertCircle,
  Users, Building, Timer
} from "lucide-react";
import { Link, useRoute } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { MOCK_JOBS } from "@/lib/jobData";
import { motion } from "framer-motion";

export default function JobDetail() {
  const [match, params] = useRoute("/emplois/:id");
  const [isSaved, setIsSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<"details" | "company">("details");

  const job = useMemo(() => {
    return MOCK_JOBS.find(j => j.id === params?.id) || MOCK_JOBS[0];
  }, [params?.id]);

  if (!job) return null;

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      <main className="pb-24">
        {/* Navigation / Breadcrumb */}
        <div className="bg-white border-b border-gray-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <Link href="/emplois" className="flex items-center gap-2 text-sm font-bold text-[#667085] hover:text-[#0A8A43] transition-colors group">
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                Retour aux offres
              </Link>
              <div className="flex items-center gap-4">
                <button className="p-2 text-[#667085] hover:text-[#0A8A43] transition-colors"><Share2 className="w-5 h-5" /></button>
                <button className="p-2 text-[#667085] hover:text-[#0A8A43] transition-colors"><Printer className="w-5 h-5" /></button>
              </div>
            </div>
          </div>
        </div>

        {/* Job Header Hero */}
        <div className="bg-white border-b border-gray-100 shadow-sm relative overflow-hidden">
           {/* Decorative background elements */}
           <div className="absolute top-0 right-0 w-1/3 h-full bg-[#0A8A43]/5 -skew-x-12 translate-x-1/2" />
           
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-12 relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-6">
                  <span className="px-4 py-1.5 bg-[#0A8A43]/10 text-[#0A8A43] text-[10px] font-black rounded-full uppercase tracking-widest border border-[#0A8A43]/20">
                    {job.type}
                  </span>
                  <span className="px-4 py-1.5 bg-gray-100 text-[#475467] text-[10px] font-black rounded-full uppercase tracking-widest">
                    {job.sector}
                  </span>
                </div>
                
                <h1 className="text-3xl lg:text-5xl font-black text-[#1D2939] mb-4 leading-tight" style={{ fontFamily: "'Merriweather', serif" }}>
                  {job.title}
                </h1>
                
                <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-[#667085]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-[#0A8A43]">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#98A2B3]">Entreprise</p>
                      <p className="text-sm font-bold text-[#1D2939]">{job.company}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-[#0A8A43]">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#98A2B3]">Lieu</p>
                      <p className="text-sm font-bold text-[#1D2939]">{job.location}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-[#0A8A43]">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#98A2B3]">Publié</p>
                      <p className="text-sm font-bold text-[#1D2939]">{job.publishDate}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col gap-4">
                <button className="px-10 py-5 bg-[#F21F26] hover:bg-[#C9171D] text-white font-black rounded-2xl shadow-xl shadow-red-500/20 transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-3">
                  POSTULER MAINTENANT <Send className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => setIsSaved(!isSaved)}
                  className={`px-10 py-5 border-2 rounded-2xl font-black transition-all flex items-center justify-center gap-3 ${isSaved ? "bg-[#0A8A43] border-[#0A8A43] text-white" : "border-gray-200 text-[#475467] hover:border-[#0A8A43] hover:text-[#0A8A43]"}`}
                >
                  <Bookmark className={`w-5 h-5 ${isSaved ? "fill-current" : ""}`} /> 
                  {isSaved ? "OFFRE ENREGISTRÉE" : "SAUVEGARDER L'OFFRE"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Content Tabs */}
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 mt-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            {/* Main Content */}
            <div className="lg:col-span-8 space-y-12">
              <div className="bg-white rounded-[2.5rem] p-8 lg:p-12 shadow-sm border border-gray-100">
                {/* Custom Tabs */}
                <div className="flex items-center gap-8 border-b border-gray-100 mb-10">
                  <button 
                    onClick={() => setActiveTab("details")}
                    className={`pb-4 text-xs font-black uppercase tracking-widest transition-all relative ${activeTab === "details" ? "text-[#0A8A43]" : "text-[#98A2B3] hover:text-[#1D2939]"}`}
                  >
                    Détails du poste
                    {activeTab === "details" && <motion.div layoutId="jobTab" className="absolute bottom-0 left-0 right-0 h-1 bg-[#0A8A43] rounded-full" />}
                  </button>
                  <button 
                    onClick={() => setActiveTab("company")}
                    className={`pb-4 text-xs font-black uppercase tracking-widest transition-all relative ${activeTab === "company" ? "text-[#0A8A43]" : "text-[#98A2B3] hover:text-[#1D2939]"}`}
                  >
                    À propos de l'entreprise
                    {activeTab === "company" && <motion.div layoutId="jobTab" className="absolute bottom-0 left-0 right-0 h-1 bg-[#0A8A43] rounded-full" />}
                  </button>
                </div>

                <div className="prose prose-lg max-w-none prose-headings:font-black prose-headings:text-[#1D2939] prose-p:text-[#475467] prose-li:text-[#475467]">
                  <h3 className="text-2xl mb-6">Description de l'offre</h3>
                  <p className="mb-8 leading-relaxed">
                    {job.description}
                  </p>

                  <h3 className="text-2xl mb-6">Missions et Responsabilités</h3>
                  <ul className="grid grid-cols-1 gap-4 mb-10">
                    {job.tasks?.map((task, i) => (
                      <li key={i} className="flex items-start gap-3 list-none">
                        <CheckCircle2 className="w-5 h-5 text-[#0A8A43] flex-shrink-0 mt-1" />
                        <span>{task}</span>
                      </li>
                    ))}
                  </ul>

                  <h3 className="text-2xl mb-6">Profil recherché</h3>
                  <ul className="grid grid-cols-1 gap-4 mb-10">
                    {job.requirements?.map((req, i) => (
                      <li key={i} className="flex items-start gap-3 list-none">
                        <div className="w-6 h-6 rounded bg-[#E8C21A]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <CheckCircle2 className="w-4 h-4 text-[#B8960A]" />
                        </div>
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>

                  {job.benefits && (
                    <>
                      <h3 className="text-2xl mb-6">Avantages</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
                        {job.benefits.map((benefit, i) => (
                          <div key={i} className="bg-[#F8F8F5] p-4 rounded-2xl flex items-center gap-3">
                            <Star className="w-5 h-5 text-[#E8C21A]" />
                            <span className="text-sm font-bold text-[#1D2939]">{benefit}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  <div className="mt-12 p-8 bg-[#0A8A43]/5 rounded-3xl border border-[#0A8A43]/10">
                    <h4 className="font-black text-[#1D2939] uppercase tracking-wider mb-4">Prêt à relever le défi ?</h4>
                    <p className="text-sm text-[#475467] mb-6">
                      Envoyez votre CV et lettre de motivation à l'adresse ci-dessous en précisant la référence <strong>{job.id}</strong>.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="flex-1 w-full p-4 bg-white rounded-2xl border border-gray-100 flex items-center gap-3">
                        <Mail className="w-5 h-5 text-[#0A8A43]" />
                        <span className="font-bold text-[#1D2939]">{job.email}</span>
                      </div>
                      <button className="px-8 py-4 bg-[#0A8A43] text-white font-black text-xs tracking-widest rounded-2xl hover:bg-[#066833] transition-colors whitespace-nowrap">
                        POSTULER PAR EMAIL
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Similar Jobs Placeholder */}
              <div>
                <h3 className="text-xl font-black text-[#1D2939] uppercase tracking-wider mb-6">Offres similaires</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {MOCK_JOBS.filter(j => j.id !== job.id).slice(0, 2).map(sj => (
                    <Link key={sj.id} href={`/emplois/${sj.id}`} className="bg-white p-6 rounded-[2rem] border border-gray-100 hover:shadow-xl transition-all group">
                      <p className="text-[9px] font-black text-[#0A8A43] uppercase tracking-widest mb-2">{sj.company}</p>
                      <h4 className="font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors mb-4 line-clamp-1">{sj.title}</h4>
                      <div className="flex items-center gap-4 text-[10px] text-[#667085] font-bold uppercase tracking-widest">
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {sj.location}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {sj.type}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Sidebar Details */}
            <aside className="lg:col-span-4 space-y-8">
              <div className="bg-[#1D2939] rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden group">
                {/* Decor */}
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#0A8A43] via-[#E8C21A] to-[#F21F26]" />
                
                <h3 className="font-black text-xs uppercase tracking-[0.2em] mb-8 text-[#E8C21A]">Récapitulatif</h3>
                
                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/40">
                      <Timer className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Date limite</p>
                      <p className="text-sm font-bold text-[#F21F26]">{job.deadline}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/40">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Expérience</p>
                      <p className="text-sm font-bold">{job.experience}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/40">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Salaire</p>
                      <p className="text-sm font-bold">{job.salary || "Non communiqué"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/40">
                      <Building className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Secteur</p>
                      <p className="text-sm font-bold">{job.sector}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-10 pt-10 border-t border-white/5">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-[#1D2939] font-black uppercase tracking-tighter">
                      {job.company?.[0]}
                    </div>
                    <div>
                      <h4 className="font-black text-sm uppercase tracking-tight">{job.company}</h4>
                      <Link href="#" className="text-[10px] text-[#0A8A43] font-bold hover:underline">Voir le site web ↗</Link>
                    </div>
                  </div>
                  <p className="text-xs text-white/40 leading-relaxed italic">
                    "Une entreprise engagée pour le développement durable du Cameroun et l'émergence de talents locaux."
                  </p>
                </div>
              </div>

              {/* Safety Warning */}
              <div className="bg-white rounded-3xl p-6 border border-red-50 shadow-sm">
                <div className="flex items-start gap-4">
                  <AlertCircle className="w-6 h-6 text-[#F21F26] flex-shrink-0" />
                  <div>
                    <h4 className="text-xs font-black text-[#F21F26] uppercase tracking-wider mb-2">Avertissement</h4>
                    <p className="text-[11px] text-[#667085] leading-relaxed">
                      Cameroon Tribune et la SOPECAM ne demandent jamais de paiement pour le dépôt d'une candidature ou l'accès à un entretien. Ne versez jamais d'argent à un prétendu intermédiaire.
                    </p>
                  </div>
                </div>
              </div>

              {/* Ad Placeholder */}
              <div className="aspect-[4/5] bg-gray-100 rounded-[2.5rem] flex flex-col items-center justify-center p-8 text-center border-2 border-dashed border-gray-200">
                <span className="text-[9px] font-black text-[#98A2B3] uppercase tracking-[0.2em] mb-4">Publicité</span>
                <p className="text-sm font-black text-[#667085] uppercase tracking-tight">Espace disponible pour votre annonce</p>
              </div>
            </aside>

          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function Star({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-1.72 1.976-2.488 1.413l-3.976-2.888a1 1 0 00-1.175 0l-3.976 2.888c-.768.563-2.788-.491-2.488-1.413l1.518-4.674a1 1 0 00-.363-1.118L2.98 10.101c-.783-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
    </svg>
  );
}
