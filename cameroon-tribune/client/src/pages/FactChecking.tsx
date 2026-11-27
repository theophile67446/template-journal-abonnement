import { useState, useEffect } from "react";
import { 
  Search, CheckCircle, XCircle, AlertCircle, Calendar, ArrowRight, 
  ShieldCheck, Info, Share2, Send, MessageSquare, Filter, ChevronRight, X 
} from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { motion, AnimatePresence } from "framer-motion";

type Verdict = "Vrai" | "Faux" | "Imprécis";

interface FactCheck {
  id: string;
  title: string;
  rumor: string;
  verdict: Verdict;
  explanation: string;
  detailedAnalysis: string;
  date: string;
  category: string;
  image: string;
  sourceCount: number;
}

const MOCK_FACT_CHECKS: FactCheck[] = [
  {
    id: "1",
    title: "Prétendue augmentation du prix du pain au Cameroun",
    rumor: "Une note circulant sur WhatsApp affirme que la baguette de pain passera à 200 FCFA dès demain.",
    verdict: "Faux",
    explanation: "Le Ministère du Commerce a démenti cette information. Les prix restent inchangés et régulés par l'État.",
    detailedAnalysis: "Après vérification auprès de la brigade nationale de contrôle et de la répression des fraudes, aucune augmentation n'a été autorisée. Le prix de la baguette de 200g reste fixé à 150 FCFA. Les rumeurs proviennent d'un document falsifié datant de 2021 lors de la crise du blé.",
    date: "24 Mars 2026",
    category: "ÉCONOMIE",
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=800&auto=format&fit=crop",
    sourceCount: 4,
  },
  {
    id: "2",
    title: "Vaccination obligatoire pour les écoliers : ce qu'il faut savoir",
    rumor: "Une nouvelle campagne de vaccination serait obligatoire pour l'inscription scolaire.",
    verdict: "Imprécis",
    explanation: "La vaccination est recommandée pour certaines maladies mais n'est pas une condition d'exclusion définitive.",
    detailedAnalysis: "La note ministérielle mentionne que le carnet de vaccination doit être présenté, mais l'absence d'un vaccin spécifique ne peut entraîner le renvoi immédiat de l'élève. Cependant, des séances de rattrapage sont systématiquement organisées dans les établissements.",
    date: "22 Mars 2026",
    category: "SANTÉ",
    image: "https://images.unsplash.com/photo-1632215644955-dc08aa1f2b44?q=80&w=800&auto=format&fit=crop",
    sourceCount: 2,
  },
  {
    id: "3",
    title: "Le Cameroun qualifié d'office pour la prochaine Coupe du Monde ?",
    rumor: "Une rumeur indique que le Cameroun est déjà qualifié suite à une décision de la FIFA.",
    verdict: "Faux",
    explanation: "Le processus de qualification est toujours en cours. Aucun pays n'est qualifié d'office en dehors du pays hôte.",
    detailedAnalysis: "La FIFA n'a pris aucune décision de ce type. La qualification se joue sur le terrain lors des éliminatoires de la zone Afrique (CAF). Le tirage au sort des groupes a seulement eu lieu récemment.",
    date: "20 Mars 2026",
    category: "SPORTS",
    image: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=800&auto=format&fit=crop",
    sourceCount: 3,
  },
  {
    id: "4",
    title: "Découverte de gisements de lithium dans l'Adamaoua",
    rumor: "Des géologues auraient confirmé la présence massive de lithium dans la région de l'Adamaoua.",
    verdict: "Vrai",
    explanation: "Le Ministère des Mines a effectivement confirmé des indices probants après les premières phases de prospection.",
    detailedAnalysis: "Les prélèvements effectués par la SONAMINES (Société Nationale des Mines) révèlent des teneurs exceptionnelles en lithium dans plusieurs localités. Les études de faisabilité pour l'exploitation industrielle vont débuter au second semestre 2026.",
    date: "18 Mars 2026",
    category: "ÉCONOMIE",
    image: "https://images.unsplash.com/photo-1525920980207-680465787680?q=80&w=800&auto=format&fit=crop",
    sourceCount: 5,
  },
];

const VerdictBadge = ({ verdict, large = false }: { verdict: Verdict; large?: boolean }) => {
  const styles = {
    Vrai: "bg-green-100 text-green-700 border-green-200",
    Faux: "bg-red-100 text-red-700 border-red-200",
    Imprécis: "bg-orange-100 text-orange-700 border-orange-200",
  };

  const icons = {
    Vrai: <CheckCircle className={`${large ? 'w-5 h-5' : 'w-4 h-4'} mr-2`} />,
    Faux: <XCircle className={`${large ? 'w-5 h-5' : 'w-4 h-4'} mr-2`} />,
    Imprécis: <AlertCircle className={`${large ? 'w-5 h-5' : 'w-4 h-4'} mr-2`} />,
  };

  return (
    <span className={`inline-flex items-center ${large ? 'px-6 py-2 text-sm' : 'px-3 py-1 text-[10px]'} rounded-full font-black border uppercase tracking-wider shadow-sm ${styles[verdict]}`}>
      {icons[verdict]}
      {verdict}
    </span>
  );
};

export default function FactChecking() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState<Verdict | "All">("All");
  const [selectedFC, setSelectedFC] = useState<FactCheck | null>(null);
  const [isReporting, setIsReporting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  const filteredItems = MOCK_FACT_CHECKS.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         item.rumor.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === "All" || item.verdict === filter;
    return matchesSearch && matchesFilter;
  });

  const handleReport = (e: React.FormEvent) => {
    e.preventDefault();
    setReportSuccess(true);
    setTimeout(() => {
      setReportSuccess(false);
      setIsReporting(false);
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-[#F0F2F5]">
      <Header />
      
      {/* Premium Hero Section */}
      <section className="bg-white border-b relative overflow-hidden pt-16 pb-24">
         <div className="absolute top-0 right-0 w-1/2 h-full bg-[#F21F26]/5 -skew-x-12 transform origin-top-right pointer-events-none" />
         <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10 text-center lg:text-left">
            <div className="flex flex-col lg:flex-row items-center gap-12">
               <div className="lg:w-7/12">
                  <motion.div 
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                  >
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#F21F26]/10 text-[#F21F26] rounded-full text-xs font-black mb-6 border border-[#F21F26]/20 shadow-sm">
                      <ShieldCheck className="w-4 h-4" />
                      SERVICE DE VÉRIFICATION OFFICIEL
                    </div>
                    <h1 className="text-4xl md:text-6xl font-black text-[#1D2939] mb-6 leading-tight">
                      Démêlez le <span className="text-[#F21F26]">Vrai</span> du <span className="text-gray-400">Faux</span>.
                    </h1>
                    <p className="text-xl text-[#475467] leading-relaxed mb-10 max-w-2xl mx-auto lg:mx-0">
                      Chaque jour, notre rédaction passe au crible les rumeurs virales pour vous apporter une information fiable, sourcée et vérifiée.
                    </p>
                    
                    {/* Real-time Stats */}
                    <div className="grid grid-cols-3 gap-6 max-w-lg mb-12">
                       <div className="text-center lg:text-left">
                          <div className="text-2xl font-black text-[#F21F26]">1,240+</div>
                          <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Rumeurs vérifiées</div>
                       </div>
                       <div className="text-center lg:text-left">
                          <div className="text-2xl font-black text-[#1D2939]">450+</div>
                          <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Fake news isolées</div>
                       </div>
                       <div className="text-center lg:text-left border-l pl-6 border-gray-100">
                          <div className="text-2xl font-black text-[#0A8A43]">99%</div>
                          <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Taux de précision</div>
                       </div>
                    </div>

                    <div className="relative max-w-2xl shadow-xl rounded-2xl">
                      <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-gray-400" />
                      <input
                        type="text"
                        className="w-full pl-16 pr-8 py-5 bg-white border-2 border-transparent rounded-2xl focus:border-[#F21F26] outline-none transition-all text-lg placeholder:text-gray-400"
                        placeholder="Une rumeur WhatsApp ? Un sujet viral ? Vérifiez ici..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </motion.div>
               </div>
               
               <div className="lg:w-5/12 hidden lg:block">
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="relative bg-white p-6 rounded-[2.5rem] shadow-2xl border border-gray-100"
                  >
                     <div className="aspect-square bg-gray-50 rounded-[2rem] flex items-center justify-center overflow-hidden">
                        <img 
                          src="https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?q=80&w=800&auto=format&fit=crop" 
                          alt="Verification" 
                          className="w-full h-full object-cover opacity-80"
                        />
                        <div className="absolute inset-x-8 bottom-8 p-6 bg-white/90 backdrop-blur-md rounded-2xl shadow-lg border border-white">
                           <div className="flex items-center gap-2 mb-2">
                              <div className="w-2 h-2 rounded-full bg-[#F21F26] animate-pulse" />
                              <span className="text-[10px] font-black text-[#F21F26] tracking-widest">DERNIER DÉBUNKAGE</span>
                           </div>
                           <h4 className="font-bold text-sm text-[#1D2939]">« Subvention gouvernementale de 100.000 FCFA » : FAUX</h4>
                        </div>
                     </div>
                  </motion.div>
               </div>
            </div>
         </div>
      </section>

      {/* Main Experience */}
      <main className="max-w-[1280px] mx-auto px-4 lg:px-8 py-20">
         <div className="flex flex-col lg:flex-row gap-16">
            
            {/* Control Panel */}
            <aside className="lg:w-80 flex-shrink-0">
               <div className="sticky top-32">
                  <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 mb-8">
                     <div className="flex items-center gap-3 mb-8">
                        <Filter className="w-5 h-5 text-[#F21F26]" />
                        <h3 className="font-black text-sm uppercase tracking-widest text-[#1D2939]">Vérifications</h3>
                     </div>
                     <div className="space-y-2">
                        {[
                           { id: "All", label: "Tous les dossiers", count: MOCK_FACT_CHECKS.length },
                           { id: "Vrai", label: "Véréfiés Vrai", color: "text-green-600", bg: "bg-green-50" },
                           { id: "Faux", label: "Véréfiés Faux", color: "text-red-600", bg: "bg-red-50" },
                           { id: "Imprécis", label: "Contenus Imprécis", color: "text-orange-600", bg: "bg-orange-50" },
                        ].map((v) => (
                           <button
                             key={v.id}
                             onClick={() => setFilter(v.id as any)}
                             className={`w-full flex items-center justify-between px-5 py-4 rounded-2xl text-sm font-bold transition-all ${
                                filter === v.id 
                                  ? `bg-[#1D2939] text-white shadow-lg` 
                                  : "bg-transparent text-gray-500 hover:bg-gray-100"
                             }`}
                           >
                              {v.label}
                              {filter === v.id && (
                                <motion.div layoutId="dot" className="w-1.5 h-1.5 rounded-full bg-white" />
                              )}
                           </button>
                        ))}
                     </div>
                  </div>

                  <div className="bg-gradient-to-br from-[#1D2939] to-[#0A0C10] p-8 rounded-[2rem] text-white relative overflow-hidden group">
                     <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/5 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
                     <h4 className="text-sm font-black uppercase tracking-widest mb-4">Signalement</h4>
                     <p className="text-gray-400 text-xs leading-relaxed mb-8">
                        Vous avez repéré une rumeur virale sur WhatsApp ou Facebook ? Soumettez-la à nos journalistes d'investigation.
                     </p>
                     <button 
                        onClick={() => setIsReporting(true)}
                        className="w-full py-4 bg-[#F21F26] hover:bg-white hover:text-[#1D2939] text-white text-xs font-black rounded-xl transition-all flex items-center justify-center gap-2"
                     >
                        SIGNALER UN CONTENU
                        <Send className="w-3.5 h-3.5" />
                     </button>
                  </div>
               </div>
            </aside>

            {/* Content Feed */}
            <div className="flex-grow">
               <div className="flex flex-col gap-10">
                  <AnimatePresence mode="popLayout">
                     {filteredItems.map((item, idx) => (
                        <motion.article 
                          layout
                          key={item.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.5, delay: idx * 0.05 }}
                          className="bg-white rounded-[2.5rem] overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all flex flex-col md:flex-row group"
                        >
                           <div className="md:w-5/12 lg:w-4/12 h-[320px] md:h-auto overflow-hidden relative">
                              <img 
                                src={item.image} 
                                alt="" 
                                className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-8">
                                 <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded text-[10px] text-white font-black uppercase tracking-widest w-fit mb-4">
                                    {item.category}
                                 </div>
                              </div>
                           </div>
                           
                           <div className="md:w-7/12 lg:w-8/12 p-8 lg:p-12 flex flex-col">
                              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                                 <VerdictBadge verdict={item.verdict} />
                                 <div className="flex items-center gap-4 text-xs font-bold text-gray-400 uppercase tracking-wider">
                                    <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {item.date}</span>
                                    <span className="flex items-center gap-1.5"><Info className="w-4 h-4" /> {item.sourceCount} sources</span>
                                 </div>
                              </div>

                              <h2 className="text-2xl lg:text-3xl font-black text-[#1D2939] mb-4 group-hover:text-[#F21F26] transition-colors leading-snug">
                                 {item.title}
                              </h2>

                              <div className="relative mb-6">
                                 <div className="absolute left-0 top-0 bottom-0 w-1 rounded-full bg-[#1D2939]/10" />
                                 <p className="pl-6 italic text-[#475467] text-lg leading-relaxed">
                                    "{item.rumor}"
                                 </p>
                              </div>

                              <p className="text-gray-500 leading-relaxed mb-10 line-clamp-3">
                                 {item.explanation}
                              </p>

                              <div className="mt-auto flex items-center justify-between border-t border-gray-50 pt-8">
                                 <button 
                                    onClick={() => setSelectedFC(item)}
                                    className="px-8 py-3 bg-[#1D2939] text-white text-xs font-black rounded-full hover:bg-[#F21F26] transition-all flex items-center gap-3 group/btn"
                                 >
                                    LIRE L'ENQUÊTE COMPLÈTE
                                    <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                                 </button>
                                 <div className="flex items-center gap-6">
                                    <button className="text-gray-400 hover:text-[#1D2939] transition-colors" title="Partager"><Share2 className="w-5 h-5" /></button>
                                    <button className="text-gray-400 hover:text-[#1D2939] transition-colors" title="Commenter"><MessageSquare className="w-5 h-5" /></button>
                                 </div>
                              </div>
                           </div>
                        </motion.article>
                     ))}
                  </AnimatePresence>

                  {filteredItems.length === 0 && (
                     <div className="text-center py-32 bg-white rounded-[3rem] border-2 border-dashed border-gray-100">
                        <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                           <Search className="w-10 h-10 text-gray-300" />
                        </div>
                        <h3 className="text-2xl font-black text-[#1D2939] mb-4">Silence Radio</h3>
                        <p className="text-gray-500 max-w-sm mx-auto">
                           Aucune vérification ne correspond à votre recherche. Soumettez-nous ce sujet pour une future enquête !
                        </p>
                     </div>
                  )}
               </div>
            </div>
         </div>
      </main>

      {/* Detail View Overlay */}
      <AnimatePresence>
         {selectedFC && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
               <motion.div 
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 exit={{ opacity: 0 }}
                 onClick={() => setSelectedFC(null)}
                 className="absolute inset-0 bg-[#1D2939]/80 backdrop-blur-md"
               />
               <motion.div 
                 layoutId={selectedFC.id}
                 initial={{ opacity: 0, scale: 0.9, y: 20 }}
                 animate={{ opacity: 1, scale: 1, y: 0 }}
                 exit={{ opacity: 0, scale: 0.9, y: 20 }}
                 className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-[3rem] shadow-2xl overflow-y-auto"
               >
                  <button 
                     onClick={() => setSelectedFC(null)}
                     className="absolute top-8 right-8 w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center hover:bg-[#F21F26] hover:text-white transition-all z-10"
                  >
                     <X className="w-6 h-6" />
                  </button>

                  <div className="relative h-80 lg:h-[400px]">
                     <img src={selectedFC.image} alt="" className="w-full h-full object-cover" />
                     <div className="absolute inset-0 bg-gradient-to-t from-white via-white/40 to-transparent" />
                     <div className="absolute bottom-12 left-12 right-12 text-center lg:text-left">
                        <div className="inline-block mb-6">
                           <VerdictBadge verdict={selectedFC.verdict} large />
                        </div>
                        <h2 className="text-3xl lg:text-5xl font-black text-[#1D2939] leading-tight max-w-3xl">
                           {selectedFC.title}
                        </h2>
                     </div>
                  </div>

                  <div className="p-12 lg:p-16">
                     <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                        <div className="lg:col-span-8">
                           <h4 className="flex items-center gap-3 font-black text-sm uppercase mb-6 tracking-widest text-[#F21F26]">
                              <ShieldCheck className="w-5 h-5" />
                              ANALYSE DES EXPERTS
                           </h4>
                           <div className="prose prose-lg prose-slate max-w-none">
                              <p className="text-xl leading-relaxed text-[#1D2939] font-medium mb-10 border-b pb-10 border-gray-100">
                                 {selectedFC.explanation}
                              </p>
                              <div className="space-y-6 text-gray-500 leading-relaxed text-lg">
                                 {selectedFC.detailedAnalysis.split('. ').map((para, i) => (
                                    <p key={i}>{para}.</p>
                                 ))}
                              </div>
                           </div>
                        </div>

                        <div className="lg:col-span-4 space-y-8">
                           <div className="bg-[#1D2939] p-8 rounded-3xl text-white">
                              <h5 className="font-black text-xs uppercase tracking-widest mb-6 border-b border-white/10 pb-4">Résumé de l'enquête</h5>
                              <div className="space-y-6">
                                 <div>
                                    <div className="text-[10px] text-gray-400 font-bold uppercase mb-1">Dossier publié le</div>
                                    <div className="font-bold text-sm">{selectedFC.date}</div>
                                 </div>
                                 <div>
                                    <div className="text-[10px] text-gray-400 font-bold uppercase mb-1">Rubrique</div>
                                    <div className="font-bold text-sm">{selectedFC.category}</div>
                                 </div>
                                 <div>
                                    <div className="text-[10px] text-gray-400 font-bold uppercase mb-1">Sources consultées</div>
                                    <div className="font-bold text-sm">{selectedFC.sourceCount} officielles</div>
                                 </div>
                              </div>
                           </div>
                           
                           <div className="p-8 border-2 border-gray-100 rounded-3xl flex flex-col items-center text-center">
                              <Share2 className="w-8 h-8 text-[#F21F26] mb-4" />
                              <h5 className="font-bold text-sm mb-4">Aidez-nous à lutter contre la désinformation</h5>
                              <button className="w-full py-3 bg-[#F21F26] text-white rounded-xl text-xs font-black shadow-lg shadow-[#F21F26]/20">
                                 DIFFUSER CE VERDICT
                              </button>
                           </div>
                        </div>
                     </div>
                  </div>
               </motion.div>
            </div>
         )}
      </AnimatePresence>

      {/* Report Form Overlay */}
      <AnimatePresence>
         {isReporting && (
            <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4">
               <motion.div 
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 exit={{ opacity: 0 }}
                 onClick={() => setIsReporting(false)}
                 className="absolute inset-0 bg-[#0A0C10]/95 backdrop-blur-md"
               />
               <motion.div 
                 initial={{ y: "100%" }}
                 animate={{ y: 0 }}
                 exit={{ y: "100%" }}
                 className="relative w-full max-w-xl bg-white rounded-t-[3rem] sm:rounded-[3rem] overflow-hidden shadow-2xl"
               >
                  <div className="bg-[#F21F26] p-10 text-white relative">
                     <button 
                        onClick={() => setIsReporting(false)}
                        className="absolute top-8 right-8 text-white/60 hover:text-white"
                     >
                        <X className="w-8 h-8" />
                     </button>
                     <h3 className="text-3xl font-black mb-2">Signalement</h3>
                     <p className="text-white/80">Soumettez une rumeur à notre rédaction.</p>
                  </div>

                  {reportSuccess ? (
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="p-16 text-center"
                    >
                       <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
                          <CheckCircle className="w-10 h-10" />
                       </div>
                       <h4 className="text-2xl font-black text-[#1D2939] mb-4">Signalement reçu !</h4>
                       <p className="text-gray-500">
                          Merci de votre contribution. Nos journalistes vont analyser votre soumission dans les plus brefs délais.
                       </p>
                    </motion.div>
                  ) : (
                    <form onSubmit={handleReport} className="p-10 space-y-6">
                       <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-3">Sujet de la rumeur</label>
                          <input 
                             required
                             type="text" 
                             className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-[#F21F26] focus:bg-white outline-none transition-all font-medium"
                             placeholder="Ex: Prime de Noël suspendue..."
                          />
                       </div>
                       <div>
                          <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-3">Détails ou lien</label>
                          <textarea 
                             required
                             rows={4}
                             className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-[#F21F26] focus:bg-white outline-none transition-all font-medium resize-none"
                             placeholder="Donnez plus de contexte (Où avez-vous vu cela ?)"
                          />
                       </div>
                       <div className="flex items-start gap-4 p-4 bg-amber-50 rounded-2xl text-amber-700 text-xs leading-relaxed">
                          <Info className="w-5 h-5 flex-shrink-0" />
                          <span>Votre signalement sera traité de manière anonyme par notre équipe de fact-checkers.</span>
                       </div>
                       <button className="w-full py-5 bg-[#1D2939] hover:bg-[#F21F26] text-white font-black rounded-2xl transition-all shadow-xl shadow-[#1D2939]/20">
                          ENVOYER LE SIGNALEMENT
                       </button>
                    </form>
                  )}
               </motion.div>
            </div>
         )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
