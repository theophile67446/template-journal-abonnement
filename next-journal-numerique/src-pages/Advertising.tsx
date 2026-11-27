"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  BarChart3, Users, Globe, Target, Layout, Maximize2, 
  Download, Send, CheckCircle2, Award, Zap, Building2,
  Table as TableIcon, HelpCircle, Loader2, Sparkles,
  Search, Smartphone, Eye, Monitor, X,
  Calendar, Clock, CheckCircle, AlertCircle
} from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";

const AD_FORMATS = [
  {
    icon: <Maximize2 className="w-8 h-8 text-[#0A8A43]" />,
    name: "Mégabannière VIP (Masthead)",
    dimensions: "970 x 90 px",
    position: "Haut de page (Header Global)",
    visibility: "100% (Impact Maximum)",
    benefit: "Domination visuelle immédiate dès l'ouverture du site.",
    unitPrice: "250 000 FCFA / semaine",
    previewTitle: "Emplacement Header (Masthead)",
    previewDesc: "Le format le plus prestigieux, visible sur absolument toutes les pages du site juste en dessous du menu."
  },
  {
    icon: <Layout className="w-8 h-8 text-[#F21F26]" />,
    name: "Pavé Classique",
    dimensions: "300 x 250 px",
    position: "Sidebar (Toutes pages)",
    visibility: "Haute répétition",
    benefit: "Idéal pour le reciblage et la mémorisation de marque.",
    unitPrice: "85 000 FCFA / semaine",
    previewTitle: "Emplacement Sidebar (Pavé)",
    previewDesc: "Placé stratégiquement à droite des articles pour une lecture au fil de l'œil."
  },
  {
    icon: <Award className="w-8 h-8 text-[#E8C21A]" />,
    name: "Habillage Site (Skinning)",
    dimensions: "Sur mesure",
    position: "Périphérie du contenu",
    visibility: "Exclusivité Totale",
    benefit: "Immersion publicitaire complète pour vos lancements majeurs.",
    unitPrice: "1 250 000 FCFA / mois",
    previewTitle: "Habillage de Site (Skin)",
    previewDesc: "Votre marque entoure l'intégralité du contenu éditorial pour une immersion à 360°."
  },
  {
    icon: <BarChart3 className="w-8 h-8 text-[#0A8A43]" />,
    name: "In-Article (Contextuel)",
    dimensions: "Flexible (Text-based)",
    position: "Cœur des articles (entre paragraphes)",
    visibility: "100% (Engagement garanti)",
    benefit: "Votre publicité s'insère naturellement dans le parcours de lecture.",
    unitPrice: "125 000 FCFA / semaine",
    previewTitle: "Publicité In-Article",
    previewDesc: "L'emplacement le plus engageant. Votre message s'affiche dynamiquement après 2 ou 3 paragraphes dans les rubriques de votre choix (Ex: Économie, Politique)."
  },
  {
    icon: <Target className="w-8 h-8 text-[#0D6DAE]" />,
    name: "Articles Sponsorisés",
    dimensions: "Contenu natif",
    position: "Flux éditorial",
    visibility: "Engagement & SEO",
    benefit: "Crédibilité éditoriale et narration de marque (Storytelling).",
    unitPrice: "150 000 FCFA / article",
    previewTitle: "Contenu Natif (Sponsorisé)",
    previewDesc: "Un article complet rédigé pour votre marque, intégré naturellement dans le fil d'actualité."
  },
  {
    icon: <Monitor className="w-8 h-8 text-[#0D6DAE]" />,
    name: "Rectangle Milieu (Homepage)",
    dimensions: "300 x 600 px",
    position: "Milieu de la homepage",
    visibility: "Très haute (Défilement naturel)",
    benefit: "Capte l'attention lors du scroll, au cœur de la page d'accueil.",
    unitPrice: "95 000 FCFA / semaine",
    previewTitle: "Emplacement Rectangle Milieu",
    previewDesc: "Inséré au centre de la page d'accueil, il est visible par tous les lecteurs qui défilent naturellement vers le bas."
  },
  {
    icon: <Smartphone className="w-8 h-8 text-[#E8C21A]" />,
    name: "Mobile Banner (Bas de page)",
    dimensions: "320 x 50 px",
    position: "Bas de page mobile",
    visibility: "100% Mobile (Ancré en bas)",
    benefit: "Format sticky idéal pour les campagnes ciblant les lecteurs sur smartphone.",
    unitPrice: "55 000 FCFA / semaine",
    previewTitle: "Emplacement Mobile Banner",
    previewDesc: "Bandeau sticky affiché en bas de l'écran sur mobile. Format idéal pour les CTA et promotions flash."
  }
];

const AD_PACKS = [
  {
    id: "starter",
    name: "OFFRE STARTER",
    price: "150 000",
    period: "par quinzaine",
    description: "Visibilité ciblée pour vos évènements ponctuels.",
    features: [
      "Position Sidebar Standard",
      "Format Pavé (300x250)",
      "Ciblage par thématique",
      "Rapport de performance hebdomadaire"
    ],
    cta: "Demander un devis",
    premium: false
  },
  {
    id: "business",
    name: "OFFRE BUSINESS",
    price: "450 000",
    period: "par mois",
    description: "La puissance de Cameroon Tribune pour votre croissance.",
    features: [
      "Format Masthead VIP (970x90) Homepage",
      "Position Articles & Rubriques",
      "2 Articles Sponsorisés / mois",
      "Social Media (Relais Facebook/X)",
      "Account Manager dédié"
    ],
    cta: "Choisir Business",
    premium: true
  },
  {
    id: "institutionnel",
    name: "OFFRE INSTITUTIONNELLE",
    price: "1 250 000",
    period: "par mois",
    description: "Dispositif d'envergure pour la communication d'État et grands groupes.",
    features: [
      "Habillage HP Exclusif (Skinning)",
      "Masthead VIP (970x90) toutes pages",
      "Publi-reportage Multi-support (Web + Print)",
      "Ciblage par Rubriques (Éco, Sports...)",
      "Format In-Article inclus",
      "Suivi de performance en temps réel"
    ],
    cta: "Contacter Régie",
    premium: false
  },
  {
    id: "legal",
    name: "PACK ANNONCES LÉGALES",
    price: "750 000",
    period: "par an",
    description: "Accès illimité aux avis de constitution, ventes aux enchères et actes juridiques.",
    features: [
      "Consultation intégrale certifiée",
      "Alertes juridiques par email",
        "Consultation numérique certifiée",
        "Espace archivage protégé"
    ],
    cta: "Souscrire Pack Juridique",
    premium: true
  }
];

export default function Advertising() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [selectedPack, setSelectedPack] = useState("Type de demande");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [previewFormat, setPreviewFormat] = useState<any>(null);

  // AIMS - State Management for Inventory
  const [inventory, setInventory] = useState([
    { id: "masthead", name: "Masthead VIP (Header)", status: ["busy", "free", "free", "busy"], tag: "Exclusif", price: 250000 },
    { id: "pave", name: "Pavé Sidebar (300x250)", status: ["free", "free", "free", "free"], tag: "Rotatif", price: 85000 },
    { id: "article-incontent", name: "In-Article (Contextuel)", status: ["free", "busy", "free", "free"], tag: "Ciblage", price: 125000 },
    { id: "skinning", name: "Habillage HP (Skinning)", status: ["busy", "busy", "free", "busy"], tag: "Prestige", price: 1250000 },
    { id: "sponsored", name: "Article Sponsorisé", status: ["free", "free", "busy", "free"], tag: "Natif", price: 150000 },
    { id: "legal-notice", name: "Publication Annonce Légale", status: ["free", "free", "free", "free"], tag: "Juridique", price: 75000 },
  ]);

  const [bookingSlot, setBookingSlot] = useState<any>(null); // { formatId, weekIdx, formatName, weekLabel, price }
  const [paymentStep, setPaymentStep] = useState<"details" | "payment" | "success">("details");
  const [phoneNumber, setPhoneNumber] = useState("");

  const weeks = [
    { id: 13, label: "S. 13", dates: "30 Mar - 05 Avr" },
    { id: 14, label: "S. 14", dates: "06 Avr - 12 Avr" },
    { id: 15, label: "S. 15", dates: "13 Avr - 19 Avr" },
    { id: 16, label: "S. 16", dates: "20 Avr - 26 Avr" },
  ];

  const handlePackSelection = (packName: string) => {
    setSelectedPack(`Devis ${packName}`);
    document.getElementById("contact-section")?.scrollIntoView({ behavior: "smooth" });
  };

  const startBooking = (row: any, weekIdx: number) => {
    setBookingSlot({
      formatId: row.id,
      weekIdx,
      formatName: row.name,
      weekLabel: weeks[weekIdx].label,
      weekDates: weeks[weekIdx].dates,
      price: row.price
    });
    setPaymentStep("details");
    setIsSuccess(false);
  };

  const startSubscription = (pack: any) => {
    setBookingSlot({
      formatId: pack.id,
      formatName: pack.name,
      weekLabel: "Abonnement Annuel",
      weekDates: "Accès illimité 365 jours",
      price: parseInt(pack.price.replace(/\s/g, ''))
    });
    setPaymentStep("details");
    setIsSuccess(false);
  };

  const processPayment = () => {
    setIsSubmitting(true);
    // Simulate Mobile Money processing
    setTimeout(() => {
      // Update local inventory state
      setInventory(prev => prev.map(row => {
        if (row.id === bookingSlot.formatId) {
          const newStatus = [...row.status];
          newStatus[bookingSlot.weekIdx] = "busy";
          return { ...row, status: newStatus };
        }
        return row;
      }));
      setPaymentStep("success");
      setIsSubmitting(false);
    }, 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Demande publicitaire — ${selectedPack}`);
    const body = encodeURIComponent(
      `Bonjour,\n\nJe souhaite faire une demande concernant : ${selectedPack}\n\nNom / Entreprise : ${contactName}\nEmail : ${contactEmail}\n\nMerci de me recontacter dans les meilleurs délais.\n\nCordialement,\n${contactName}`
    );
    window.location.href = `mailto:regie@cameroon-tribune.cm?subject=${subject}&body=${body}`;
    setIsSuccess(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <AnimatePresence>
        {isSuccess && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1D2939]/95 backdrop-blur-sm p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-[3rem] p-12 lg:p-20 max-w-[600px] text-center shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-[#0A8A43]" />
              <div className="w-24 h-24 bg-[#F0FFF4] rounded-full flex items-center justify-center mx-auto mb-8 border-4 border-white shadow-lg">
                <CheckCircle2 className="w-12 h-12 text-[#0A8A43]" />
              </div>
              <h2 className="text-3xl lg:text-4xl font-black text-[#1D2939] mb-6">Demande Reçue !</h2>
              <p className="text-gray-500 text-lg leading-relaxed mb-10">
                Merci pour votre intérêt envers Cameroon Tribune. Un expert de notre régie publicitaire vous contactera dans les prochaines <strong>24 heures</strong> pour affiner votre stratégie.
              </p>
              <button 
                onClick={() => setIsSuccess(false)}
                className="px-12 py-5 bg-[#1D2939] text-white font-black text-xs tracking-widest rounded-2xl hover:bg-black transition-all"
              >
                RETOUR AU SITE
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Section */}
      <section className="relative pt-24 pb-32 overflow-hidden bg-[#1D2939] text-white">
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A8A43]/30 to-transparent pointer-events-none" />
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10 text-center lg:text-left">
          <div className="flex flex-col lg:flex-row items-center gap-16">
             <div className="lg:w-7/12">
               <motion.div
                 initial={{ opacity: 0, x: -30 }}
                 animate={{ opacity: 1, x: 0 }}
                 transition={{ duration: 0.6 }}
               >
                 <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/10 rounded-full text-[10px] font-black tracking-widest mb-8 border border-white/20 uppercase">
                   <Zap className="w-4 h-4 text-[#E8C21A]" />
                   Régie Publicitaire Officielle
                 </div>
                 <h1 className="text-4xl md:text-6xl lg:text-7xl font-black mb-8 leading-tight">
                   Multipliez votre <span className="text-[#0A8A43]">Impact</span> par la force de nos lecteurs.
                 </h1>
                 <p className="text-xl text-gray-400 leading-relaxed mb-12 max-w-2xl">
                   Cameroon Tribune offre aux annonceurs une vitrine premium, alliant prestige institutionnel et portée numérique massive.
                 </p>
                 
                 <div className="flex flex-wrap gap-4">
                   <button className="px-10 py-5 bg-[#0A8A43] hover:bg-[#066833] text-white font-black text-xs rounded-2xl transition-all shadow-xl shadow-[#0A8A43]/20 flex items-center gap-3">
                     <Download className="w-5 h-5" />
                     MÉDIA KIT & TARIFS 2026
                   </button>
                   <button 
                      onClick={() => document.getElementById("formats-section")?.scrollIntoView({ behavior: "smooth" })}
                      className="px-10 py-5 bg-white/5 hover:bg-white/10 text-white font-black text-xs rounded-2xl border border-white/10 transition-all flex items-center gap-3"
                    >
                     DÉCOUVRIR LES FORMATS
                     <Sparkles className="w-5 h-5 opacity-40" />
                   </button>
                 </div>
               </motion.div>
             </div>
             
             <div className="lg:w-5/12 hidden lg:block">
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white/5 p-1 rounded-[3rem] border border-white/10 backdrop-blur-sm"
                >
                   <div className="bg-[#1D2939] p-10 rounded-[2.8rem] space-y-8">
                      <div className="flex items-center justify-between">
                         <div className="text-xs font-black text-gray-400 tracking-widest uppercase">Performances Web</div>
                         <div className="px-3 py-1 bg-green-500/10 text-green-500 rounded-full text-[10px] font-black">LIVE</div>
                      </div>
                      <div className="space-y-6">
                         {[
                            { label: "Visites / mois", value: "2,5M", icon: <Users className="w-5 h-5 text-[#0A8A43]" /> },
                            { label: "Pages vues", value: "12,8M", icon: <Layout className="w-5 h-5 text-[#F21F26]" /> },
                            { label: "Mémorisation", value: "88%", icon: <Award className="w-5 h-5 text-[#E8C21A]" /> }
                         ].map((s, i) => (
                            <div key={i} className="flex items-center gap-5 p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-white/20 transition-all">
                               <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">{s.icon}</div>
                               <div>
                                  <div className="text-2xl font-black">{s.value}</div>
                                  <div className="text-[10px] text-gray-500 font-bold uppercase">{s.label}</div>
                               </div>
                            </div>
                         ))}
                      </div>
                   </div>
                </motion.div>
             </div>
          </div>
        </div>
      </section>

      {/* Main Advantage Section */}
      <section className="py-24 bg-white">
         <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
            <div className="text-center mb-20">
               <h2 className="text-sm font-black text-[#F21F26] uppercase tracking-[0.2em] mb-4">La Puissance du Quotidien National</h2>
               <h3 className="text-3xl lg:text-5xl font-black text-[#1D2939]">Pourquoi annoncer chez nous ?</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
               {[
                 {
                    icon: <Globe className="w-12 h-12" />,
                    title: "Crédibilité d'État",
                    text: "Votre marque profite de l'autorité morale et historique de Cameroon Tribune, média d'institution."
                 },
                 {
                    icon: <Target className="w-12 h-12" />,
                    title: "Audience Qualitative",
                    text: "Accédez directement aux décideurs du pays : ministères, DG de grandes entreprises, et expatriés."
                 },
                 {
                    icon: <BarChart3 className="w-12 h-12" />,
                    title: "Support Multi-canal",
                    text: "Couplez vos campagnes web avec le support papier pour une couverture nationale à 360°."
                 }
               ].map((item, idx) => (
                 <motion.div 
                   key={idx}
                   whileHover={{ y: -10 }}
                   className="p-10 bg-gray-50 rounded-[2.5rem] border border-transparent hover:border-[#0A8A43]/20 hover:bg-white hover:shadow-2xl transition-all flex flex-col items-center text-center"
                 >
                    <div className="text-[#0A8A43] mb-8">{item.icon}</div>
                    <h4 className="text-xl font-black text-[#1D2939] mb-4">{item.title}</h4>
                    <p className="text-gray-500 leading-relaxed text-sm">{item.text}</p>
                 </motion.div>
               ))}
            </div>
         </div>
      </section>

      {/* PRICING PACKS - Irresistible Offers */}
      <section className="py-32 bg-[#F9FAFB] border-y overflow-hidden relative">
         <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-white to-transparent" />
         <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
            <div className="text-center mb-20">
               <h3 className="text-3xl lg:text-5xl font-black text-[#1D2939] mb-4">Nos Offres Tout-inclus</h3>
               <p className="text-gray-500 text-lg">Des packs stratégiques conçus pour maximiser votre ROI.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
               {AD_PACKS.map((pack, idx) => (
                  <div 
                    key={idx} 
                    className={`relative p-8 rounded-[2rem] border transition-all hover:translate-y-[-5px] flex flex-col justify-between ${
                      pack.premium 
                        ? 'bg-[#1D2939] text-white border-transparent shadow-2xl scale-105 z-10' 
                        : 'bg-white border-gray-100 hover:border-gray-200'
                    }`}
                  >
                    {pack.premium && pack.id === "business" && (
                      <div className="absolute top-0 right-0 px-4 py-2 bg-[#0A8A43] text-white text-[8px] font-black uppercase tracking-widest rounded-bl-xl">
                        Plus Populaire
                      </div>
                    )}
                    
                    <div>
                      {pack.id === "legal" && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#0A8A43] text-white text-[8px] font-black rounded-full uppercase tracking-widest whitespace-nowrap">Disponible</div>}
                      <h4 className={`text-[10px] font-black uppercase tracking-[0.2em] mb-4 ${pack.premium ? "text-[#0A8A43]" : "text-gray-400"}`}>
                        {pack.name}
                      </h4>
                      <div className="flex items-baseline gap-1 mb-6">
                        <span className="text-3xl font-black">{pack.price}</span>
                        <span className="text-xs font-bold opacity-60">FCFA</span>
                        <span className="text-[10px] opacity-40 ml-1">{pack.period}</span>
                      </div>
                      <p className={`text-xs mb-8 leading-relaxed font-medium ${pack.premium ? "text-gray-400" : "text-gray-500"}`}>
                        {pack.description}
                      </p>
                      
                      <div className="space-y-3 mb-10">
                        {pack.features.map((f, i) => (
                          <div key={i} className="flex items-start gap-2">
                            <CheckCircle className={`w-3.5 h-3.5 flex-shrink-0 mt-0.5 ${pack.premium ? "text-[#0A8A43]" : "text-[#0A8A43]"}`} />
                            <span className={`text-[10px] font-bold ${pack.premium ? "text-gray-300" : "text-gray-600"}`}>{f}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button 
                      onClick={() => {
                        if (pack.id === "legal") startSubscription(pack);
                        else handlePackSelection(pack.name);
                      }}
                      className={`w-full py-4 font-black text-[9px] tracking-widest rounded-xl transition-all ${
                        pack.premium 
                          ? 'bg-[#0A8A43] text-white hover:bg-[#066833] shadow-lg shadow-[#0A8A43]/20' 
                          : 'bg-[#1D2939] text-white hover:bg-black'
                      }`}
                    >
                      {pack.cta.toUpperCase()}
                    </button>
                  </div>
               ))}
            </div>
         </div>
      </section>

      {/* UNIT RATES TABLE */}
      <section id="formats-section" className="py-24 bg-white text-left">
         <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-12 mb-16">
               <div className="text-center lg:text-left">
                  <div className="inline-flex items-center gap-2 text-[#0A8A43] mb-4">
                     <TableIcon className="w-6 h-6" />
                     <span className="text-xs font-black uppercase tracking-widest">Grille Tarifaire Unitaire</span>
                  </div>
                  <h3 className="text-3xl lg:text-5xl font-black text-[#1D2939] mb-4">Tarification au Format</h3>
                  <p className="text-gray-500 max-w-xl">Pour une présence ciblée et flexible sur des formats spécifiques.</p>
               </div>
               <div className="hidden lg:flex items-center gap-4 p-6 bg-amber-50 rounded-3xl border border-amber-100 max-w-sm">
                  <HelpCircle className="w-10 h-10 text-amber-500 flex-shrink-0" />
                  <p className="text-xs text-amber-800 font-bold leading-relaxed">
                     Les tarifs sont dégressifs en fonction du volume et de la durée de l'engagement (3, 6 ou 12 mois).
                  </p>
               </div>
            </div>

             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
               {AD_FORMATS.map((format, idx) => (
                 <motion.div 
                    key={idx} 
                    whileHover={{ scale: 1.02 }}
                    className="p-10 border-2 border-gray-50 rounded-[2.5rem] hover:border-[#0A8A43] transition-all bg-white group hover:shadow-2xl flex flex-col"
                  >
                    <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mb-8 group-hover:bg-[#0A8A43]/10 transition-colors">
                       <div className="scale-125">{format.icon}</div>
                    </div>
                    <h4 className="font-black text-lg text-[#1D2939] mb-1">{format.name}</h4>
                    <div className="text-[10px] font-black text-[#0A8A43] mb-6 uppercase tracking-wider">{format.dimensions}</div>
                    
                    <div className="space-y-4 mb-8">
                       <div className="flex items-center gap-2 text-xs">
                          <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                          <span className="text-gray-500 font-medium">Position : {format.position}</span>
                       </div>
                    </div>

                    <div className="mt-auto space-y-4">
                       <button 
                         onClick={() => setPreviewFormat(format)}
                         className="w-full py-3 bg-gray-50 hover:bg-white hover:shadow-sm border border-gray-200 rounded-xl text-[10px] font-black tracking-widest text-gray-500 hover:text-[#0A8A43] flex items-center justify-center gap-2 transition-all uppercase"
                       >
                         <Eye className="w-4 h-4" />
                         Aperçu Direct
                       </button>

                       <div className="pt-6 border-t border-gray-100">
                          <div className="text-[9px] text-gray-400 font-black uppercase tracking-widest mb-1">Tarif Unitaire</div>
                          <div className="text-lg font-black text-[#1D2939]">{format.unitPrice}</div>
                       </div>
                    </div>
                 </motion.div>
               ))}
            </div>
         </div>
      </section>

      {/* ═══════════════════════════════════════
            PLANNING & DISPONIBILITÉ (AIMS)
        ═══════════════════════════════════════ */}
      <section className="py-24 bg-gray-50 border-y border-gray-200 overflow-hidden relative">
         <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-12 mb-16">
               <div className="max-w-2xl text-center lg:text-left">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 text-blue-500 rounded-full text-[10px] font-black tracking-widest uppercase mb-4 border border-blue-500/20">
                     <Clock className="w-3 h-3" /> Inventaire en Temps Réel
                  </div>
                  <h3 className="text-3xl lg:text-5xl font-black text-[#1D2939] mb-4">Planning des Emplacements</h3>
                  <p className="text-gray-500 text-lg leading-relaxed">Vérifiez instantanément la disponibilité des espaces stratégiques pour vos prochaines campagnes.</p>
               </div>
               <div className="flex gap-4 p-2 bg-white rounded-2xl shadow-sm border border-gray-100">
                  <div className="flex items-center gap-2 px-4 py-2 bg-green-50 text-green-600 rounded-xl text-xs font-bold">
                     <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" /> Disponible
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-bold opacity-40">
                     <div className="w-2 h-2 bg-red-500 rounded-full" /> Occupé
                  </div>
               </div>
            </div>

            <div className="bg-white rounded-[3rem] shadow-2xl border border-gray-100 p-8 lg:p-12 overflow-x-auto custom-scrollbar">
               <table className="w-full min-w-[800px]">
                  <thead>
                     <tr className="border-b border-gray-100">
                        <th className="pb-8 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest px-4">Emplacement Premium</th>
                        {weeks.map(w => (
                          <th key={w.id} className="pb-8 text-center text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            <div className="flex flex-col items-center">
                               <span>{w.label}</span>
                               <span className="text-[8px] opacity-40 lowercase">{w.dates}</span>
                            </div>
                          </th>
                        ))}
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                     {inventory.map((row, i) => (
                        <tr key={i} className="group hover:bg-gray-50 transition-colors">
                           <td className="py-6 px-4">
                              <div className="flex items-center gap-4">
                                 <div className={`w-2 h-10 rounded-full ${row.status.includes('busy') ? 'bg-orange-400' : 'bg-[#0A8A43]'}`} />
                                 <div>
                                    <div className="text-sm font-black text-[#1D2939] group-hover:text-[#0A8A43] transition-colors">{row.name}</div>
                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{row.tag}</div>
                                 </div>
                              </div>
                           </td>
                           {row.status.map((s, idx) => (
                              <td key={idx} className="py-6 px-4 text-center">
                                 {s === "free" ? (
                                    <div 
                                      onClick={() => startBooking(row, idx)}
                                      className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-100 rounded-xl text-green-600 text-[10px] font-black cursor-pointer hover:bg-green-100 transition-colors"
                                    >
                                       <CheckCircle className="w-3 h-3" /> RÉSERVER
                                    </div>
                                 ) : (
                                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-gray-300 text-[10px] font-black cursor-not-allowed">
                                       <AlertCircle className="w-3 h-3" /> RÉSERVÉ
                                    </div>
                                 )}
                              </td>
                           ))}
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>

            <div className="mt-12 p-8 bg-[#1D2939] rounded-[2rem] text-white flex flex-col md:flex-row items-center justify-between gap-8 border border-white/5 shadow-2xl">
               <div className="flex items-center gap-6">
                  <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10">
                     <Calendar className="w-8 h-8 text-[#0A8A43]" />
                  </div>
                  <div>
                     <p className="text-lg font-bold">Simulateur de Disponibilité Futures</p>
                     <p className="text-gray-400 text-sm">Prévoyez vos campagnes jusqu'à 12 mois à l'avance.</p>
                  </div>
               </div>
               <div className="flex gap-4">
                  <div className="px-6 py-4 bg-white/5 rounded-xl border border-white/10 text-xs font-bold text-gray-300">
                     Sélectionner Date de Début
                  </div>
                  <div className="px-6 py-4 bg-white/5 rounded-xl border border-white/10 text-xs font-bold text-gray-300">
                     Sélectionner Date de Fin
                  </div>
                  <button className="px-8 py-4 bg-[#0A8A43] hover:bg-[#066833] text-white font-black text-xs tracking-widest rounded-xl transition-all">
                     VÉRIFIER
                  </button>
               </div>
            </div>
         </div>
      </section>
      <section id="contact-section" className="pb-32 pt-16 text-center">
         <div className="max-w-[1100px] mx-auto px-4 lg:px-8">
            <div className="bg-[#1D2939] rounded-[4rem] p-12 lg:p-24 text-white flex flex-col lg:flex-row gap-20 items-center shadow-2xl relative overflow-hidden border border-white/10">
               <div className="absolute top-0 right-0 w-96 h-96 bg-[#0A8A43]/10 rounded-full -mr-40 -mt-40 blur-[100px] pointer-events-none" />
               <div className="lg:w-1/2 text-center lg:text-left">
                  <div className="w-16 h-16 bg-[#0A8A43]/20 rounded-2xl flex items-center justify-center mb-10 mx-auto lg:mx-0">
                     <Building2 className="w-8 h-8 text-[#0A8A43]" />
                  </div>
                  <h3 className="text-4xl lg:text-5xl font-black mb-8">Prêt à dominer votre secteur ?</h3>
                  <p className="text-gray-300 text-lg leading-relaxed mb-10"> Notre équipe commerciale vous répond sous 24h avec une proposition sur mesure et un plan de déploiement optimisé.</p>
                  
                  <div className="flex flex-col gap-6">
                     <div className="flex items-center gap-5 p-4 bg-white/5 rounded-2xl">
                        <BarChart3 className="w-6 h-6 text-[#0A8A43]" />
                        <span className="text-sm font-bold">Analyse de visibilité incluse</span>
                     </div>
                     <div className="flex items-center gap-5 p-4 bg-white/5 rounded-2xl">
                        <Users className="w-6 h-6 text-[#0A8A43]" />
                        <span className="text-sm font-bold">Conseils en stratégie média</span>
                     </div>
                  </div>
               </div>

               <div className="lg:w-1/2 w-full bg-white p-12 rounded-[3rem] text-[#1D2939] shadow-2xl relative">
                  <h4 className="text-2xl font-black mb-8 text-center">Contact Régie</h4>
                  <form className="space-y-5" onSubmit={handleSubmit}>
                     <div>
                        <input required type="text" placeholder="Nom complet ou Entreprise" value={contactName} onChange={(e) => setContactName(e.target.value)} className="w-full px-6 py-5 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:border-[#0A8A43] focus:bg-white transition-all text-sm font-bold" />
                     </div>
                     <div>
                        <input required type="email" placeholder="Email professionnel" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="w-full px-6 py-5 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:border-[#0A8A43] focus:bg-white transition-all text-sm font-bold" />
                     </div>
                     <div>
                        <select 
                          value={selectedPack}
                          onChange={(e) => setSelectedPack(e.target.value)}
                          className="w-full px-6 py-5 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:border-[#0A8A43] focus:bg-white transition-all text-sm font-black appearance-none cursor-pointer text-[#0A8A43]"
                        >
                           <option>Type de demande</option>
                           <option>Devis OFFRE STARTER</option>
                           <option>Devis OFFRE BUSINESS</option>
                            <option>Devis OFFRE INSTITUTIONNELLE</option>
                            <option>Média Kit complet</option>
                            <optgroup label="Ciblage par Catégorie">
                               <option>Cibler Politique</option>
                               <option>Cibler Économie</option>
                               <option>Cibler Société</option>
                               <option>Cibler Sports</option>
                               <option>Cibler International</option>
                            </optgroup>
                            {AD_FORMATS.map(f => <option key={f.name}>Devis {f.name}</option>)}
                         </select>
                     </div>
                     <button 
                        disabled={isSubmitting}
                        className="w-full py-6 bg-[#F21F26] text-white font-black text-xs tracking-widest rounded-[1.5rem] shadow-xl shadow-[#F21F26]/20 hover:bg-[#D31920] transition-all flex items-center justify-center gap-3 mt-4 disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <>
                            CHARGEMENT...
                            <Loader2 className="w-4 h-4 animate-spin" />
                          </>
                        ) : (
                          <>
                            ENVOYER LA DEMANDE
                            <Send className="w-4 h-4" />
                          </>
                        )}
                     </button>
                  </form>
               </div>
            </div>
         </div>
      </section>

      <Footer />

      {/* MODAL RÉSERVATION & PAIEMENT (AIMS) */}
      <AnimatePresence>
        {bookingSlot && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] flex items-center justify-center bg-[#1D2939]/95 backdrop-blur-md p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white w-full max-w-[500px] rounded-[3rem] p-10 lg:p-12 shadow-2xl relative overflow-hidden text-center"
            >
              <button 
                onClick={() => setBookingSlot(null)}
                className="absolute top-8 right-8 w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              {paymentStep !== "success" && (
                <div className="mb-10 text-center">
                  <div className="w-20 h-20 bg-[#0A8A43]/10 rounded-3xl flex items-center justify-center mx-auto mb-6">
                    <Calendar className="w-10 h-10 text-[#0A8A43]" />
                  </div>
                  <h3 className="text-2xl font-black text-[#1D2939]">Finaliser la Réservation</h3>
                  <p className="text-gray-400 text-sm mt-2">{bookingSlot.formatName}</p>
                  <p className="text-[#0A8A43] text-xs font-black uppercase tracking-widest mt-1">
                    {bookingSlot.weekLabel} : {bookingSlot.weekDates}
                  </p>
                </div>
              )}

              {paymentStep === "details" && (
                <div className="space-y-6">
                  <div className="p-6 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] font-black text-gray-400 uppercase">Total à régler</span>
                      <span className="text-2xl font-black text-[#1D2939]">{bookingSlot.price.toLocaleString()} FCFA</span>
                    </div>
                    <p className="text-[10px] text-gray-500 font-bold">Inclus : Frais techniques et rapport de performance.</p>
                  </div>
                  <button 
                    onClick={() => setPaymentStep("payment")}
                    className="w-full py-5 bg-[#0A8A43] text-white font-black text-xs tracking-widest rounded-2xl hover:bg-[#066833] transition-all"
                  >
                    PROCÉDER AU PAIEMENT
                  </button>
                </div>
              )}

              {paymentStep === "payment" && (
                <div className="space-y-6">
                  <div className="p-4 bg-orange-50 border border-orange-100 rounded-xl mb-4">
                    <p className="text-[9px] text-orange-800 font-black uppercase tracking-wider leading-relaxed">
                      PAIEMENT SÉCURISÉ VIA MOBILE MONEY (MTN/ORANGE)
                    </p>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Numéro de téléphone</label>
                    <input 
                      type="tel" 
                      placeholder="6xx xxx xxx"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="w-full px-6 py-5 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:border-orange-500 focus:bg-white transition-all text-lg font-black"
                    />
                  </div>
                  <button 
                    disabled={isSubmitting || phoneNumber.length < 9}
                    onClick={processPayment}
                    className="w-full py-5 bg-orange-500 text-white font-black text-xs tracking-widest rounded-2xl hover:bg-orange-600 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>TRAITEMENT... <Loader2 className="w-4 h-4 animate-spin" /></>
                    ) : (
                      <>CONFIRMER LE PAIEMENT</>
                    )}
                  </button>
                </div>
              )}

              {paymentStep === "success" && (
                <div className="text-center py-6">
                  <div className="w-24 h-24 bg-[#F0FFF4] rounded-full flex items-center justify-center mx-auto mb-8 border-4 border-white shadow-lg animate-bounce">
                    <CheckCircle2 className="w-12 h-12 text-[#0A8A43]" />
                  </div>
                  <h3 className="text-3xl font-black text-[#1D2939] mb-4">Félicitations !</h3>
                  <p className="text-gray-500 text-sm leading-relaxed mb-10">
                    Votre emplacement a été réservé avec succès pour la période du <strong>{bookingSlot.weekDates}</strong>.
                    <br /><br />
                    Un email de confirmation contenant votre facture et les spécifications techniques vient de vous être envoyé.
                  </p>
                  <button 
                    onClick={() => setBookingSlot(null)}
                    className="px-10 py-5 bg-[#1D2939] text-white font-black text-xs tracking-widest rounded-2xl hover:bg-black transition-all"
                  >
                    FERMER LE PLANNING
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL SIMULATION APERCU */}
      <AnimatePresence>
        {previewFormat && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1D2939]/95 backdrop-blur-md p-4 lg:p-10"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white w-full max-w-[1200px] rounded-[3rem] overflow-hidden shadow-2xl flex flex-col lg:flex-row max-h-[90vh] text-left"
            >
              <div className="lg:w-8/12 bg-gray-100 p-4 lg:p-12 overflow-x-auto custom-scrollbar">
                <div className="relative bg-white shadow-2xl rounded-2xl border border-gray-200 aspect-[16/9] overflow-hidden origin-top min-w-[1000px] lg:min-w-0 xl:scale-110">
                   <div className="h-20 bg-white border-b flex items-center px-6 gap-6 sticky top-0 z-10">
                      <div className="w-24 h-8 bg-gray-200 rounded animate-pulse hidden md:block" />
                      <div className="flex-1 flex justify-center">
                         {previewFormat.name === "Mégabannière VIP (Masthead)" && (
                           <div className="w-[80%] h-12 bg-[#0A8A43] rounded border-2 border-dashed border-[#0A8A43]/50 flex items-center justify-center text-[10px] font-black text-white px-2 text-center animate-pulse">
                              VOTRE PUB ICI (MASTHEAD 970x90)
                           </div>
                         )}
                      </div>
                      <div className="w-20 h-8 bg-gray-200 rounded hidden md:block" />
                   </div>

                   <div className="p-10 flex gap-8">
                      <div className="flex-1 space-y-4">
                         <div className="h-6 w-3/4 bg-gray-200 rounded" />
                         <div className="h-4 w-full bg-gray-100 rounded" />
                         {previewFormat.name === "Articles Sponsorisés" && (
                            <div className="p-6 bg-[#0A8A43]/5 border-2 border-dashed border-[#0A8A43]/30 rounded-2xl flex items-center gap-6 animate-pulse">
                               <div className="w-24 h-24 bg-gray-200 rounded-xl" />
                               <div className="flex-1 space-y-3">
                                  <div className="h-4 w-1/4 bg-[#0A8A43]/20 rounded" />
                                  <div className="h-5 w-3/4 bg-[#1D2939]/20 rounded" />
                               </div>
                               <div className="px-4 py-2 bg-[#0A8A43] text-white text-[8px] font-black rounded">ARTICLE SPONSORISÉ</div>
                            </div>
                         )}
                         <div className="h-4 w-5/6 bg-gray-100 rounded" />
                         {previewFormat.name === "In-Article (Contextuel)" && (
                            <div className="my-8 p-6 bg-[#0A8A43]/5 border-2 border-dashed border-[#0A8A43]/30 rounded-2xl flex flex-col items-center gap-4 animate-pulse">
                               <div className="w-full h-24 bg-white rounded border flex items-center justify-center text-[10px] font-black text-[#0A8A43]">
                                  L'ESPACE PUBLICITAIRE AU CŒUR DE LA LECTURE
                               </div>
                            </div>
                         )}
                         <div className="h-4 w-full bg-gray-100 rounded" />
                      </div>
                      <div className="w-64 space-y-4">
                         {previewFormat.name === "Pavé Classique" && (
                           <div className="w-full h-52 bg-[#F21F26] rounded-xl border-2 border-dashed border-[#F21F26]/50 flex items-center justify-center text-[10px] font-black text-white px-6 text-center animate-bounce">
                              VOTRE PUB ICI (PAVÉ 300x250)
                           </div>
                         )}
                         <div className="w-full h-8 bg-gray-100 rounded" />
                         <div className="w-full h-40 bg-gray-100 rounded" />
                      </div>
                   </div>

                   {previewFormat.name === "Habillage Site (Skinning)" && (
                     <>
                       <div className="absolute top-0 left-0 bottom-0 w-20 bg-[#E8C21A]/20 border-r-2 border-dashed border-[#E8C21A] flex items-center justify-center [writing-mode:vertical-lr] text-[8px] font-black text-[#E8C21A] animate-pulse">VOTRE MARQUE (SKIN)</div>
                       <div className="absolute top-0 right-0 bottom-0 w-20 bg-[#E8C21A]/20 border-l-2 border-dashed border-[#E8C21A] flex items-center justify-center [writing-mode:vertical-lr] text-[8px] font-black text-[#E8C21A] animate-pulse">VOTRE MARQUE (SKIN)</div>
                     </>
                   )}
                </div>
                <div className="mt-8 flex justify-center gap-6">
                   <div className="flex items-center gap-2 text-gray-500 text-xs font-bold">
                      <Monitor className="w-4 h-4" /> Vue Desktop
                   </div>
                   <div className="flex items-center gap-2 text-gray-400 text-xs font-bold opacity-40">
                      <Smartphone className="w-4 h-4" /> Vue Mobile
                   </div>
                </div>
              </div>

              <div className="lg:w-4/12 p-12 lg:p-16 flex flex-col justify-between border-l border-gray-100">
                <div>
                   <button 
                     onClick={() => setPreviewFormat(null)}
                     className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-all mb-8"
                   >
                     <X className="w-5 h-5" />
                   </button>
                   
                   <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#0A8A43]/10 text-[#0A8A43] rounded-full text-[9px] font-black tracking-widest uppercase mb-4">
                      Simulation en direct
                   </div>
                   <h3 className="text-3xl font-black text-[#1D2939] mb-4">{previewFormat.previewTitle}</h3>
                   <p className="text-gray-500 text-sm leading-relaxed mb-8">{previewFormat.previewDesc}</p>
                   
                   <div className="space-y-4">
                      <div className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between">
                         <span className="text-[10px] font-black text-gray-400 uppercase">Visibilité</span>
                         <span className="text-sm font-bold text-[#1D2939]">{previewFormat.visibility}</span>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between">
                         <span className="text-[10px] font-black text-gray-400 uppercase">Performance</span>
                         <span className="text-sm font-bold text-[#0A8A43]">+85% Attention</span>
                      </div>
                   </div>
                </div>

                <div className="pt-10 space-y-3">
                   <button 
                     onClick={() => {
                        handlePackSelection(previewFormat.name);
                        setPreviewFormat(null);
                     }}
                     className="w-full py-5 bg-[#0A8A43] text-white font-black text-xs tracking-widest rounded-2xl hover:bg-[#066833] transition-all shadow-xl shadow-[#0A8A43]/20"
                   >
                     DEMANDER UN DEVIS
                   </button>
                   <p className="text-[10px] text-center text-gray-400 font-bold">Conseils de création graphique inclus</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
