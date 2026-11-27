import { useRoute } from "wouter";
import { useState, useEffect } from "react";
import { 
  ArrowLeft, 
  Calendar, 
  Camera, 
  Share2, 
  Download, 
  Maximize2,
  ChevronRight,
  History,
  Archive as ArchiveIcon,
  Tag,
  ArrowRight
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";

const COLLECTIONS_DATA: Record<string, any> = {
  "independance": {
    title: "L'Aube de la Nation",
    period: "1960 - 1970",
    description: "Les images exclusives de la proclamation de l'indépendance et des premières années de la République. Un témoignage unique sur la naissance des institutions camerounaises.",
    heroImage: "https://images.unsplash.com/photo-1590073844006-33379778ae09?auto=format&fit=crop&q=80&w=1200",
    items: [
      { id: 1, title: "Proclamation officielle", year: "1960", type: "Document", image: "https://images.unsplash.com/photo-1590073844006-33379778ae09?auto=format&fit=crop&q=80&w=800" },
      { id: 2, title: "Premier défilé civil", year: "1961", type: "Photo", image: "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&q=80&w=800" },
      { id: 3, title: "Discours présidentiel", year: "1960", type: "Archives", image: "https://images.unsplash.com/photo-1506765515384-028b60a970df?auto=format&fit=crop&q=80&w=800" },
      { id: 4, title: "Mise en place de l'administration", year: "1962", type: "Réalités", image: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&q=80&w=800" }
    ]
  },
  "sports-legends": {
    title: "L'Épopée des Lions",
    period: "1982 - 2002",
    description: "Revivez les moments de gloire du football camerounais, de l'épopée d'Italie 90 aux sacres africains successifs qui ont marqué l'identité sportive du pays.",
    heroImage: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=1200",
    items: [
      { id: 1, title: "Exploit en Italie", year: "1990", type: "Sport", image: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=800" },
      { id: 2, title: "Sacre à Sydney", year: "2000", type: "Photo", image: "https://images.unsplash.com/photo-1461896704190-2aa0f769013c?auto=format&fit=crop&q=80&w=800" },
      { id: 3, title: "Les années Roger Milla", year: "1984", type: "Légende", image: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&q=80&w=800" },
      { id: 4, title: "La Coupe d'Afrique 2002", year: "2002", type: "Archives", image: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&q=80&w=800" }
    ]
  },
  "urban-evolution": {
    title: "Villes en Mouvement",
    period: "1974 - Aujourd'hui",
    description: "La transformation architecturale et sociale de Yaoundé et Douala. Découvrez comment le paysage urbain s'est métamorphosé en un demi-siècle de croissance.",
    heroImage: "https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&q=80&w=1200",
    items: [
      { id: 1, title: "Yaoundé : Avenue Kennedy", year: "1975", type: "Urbanisme", image: "https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&q=80&w=800" },
      { id: 2, title: "Construction du Port de Douala", year: "1980", type: "Infrastructure", image: "https://images.unsplash.com/photo-1473163928189-3f11d2a7c1c3?auto=format&fit=crop&q=80&w=800" },
      { id: 3, title: "Les premiers gratte-ciel", year: "1982", type: "Architecture", image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=800" },
      { id: 4, title: "Douala la nuit", year: "2010", type: "Ville", image: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&q=80&w=800" }
    ]
  },
  "great-meetings": {
    title: "Diplomatie Historique",
    period: "1975 - 1995",
    description: "Les visites d'État et les sommets internationaux qui ont marqué le rayonnement du Cameroun. Un voyage dans les coulisses de la diplomatie africaine.",
    heroImage: "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&q=80&w=1200",
    items: [
      { id: 1, title: "Sommet de l'OUA", year: "1976", type: "Diplomatie", image: "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&q=80&w=800" },
      { id: 2, title: "Visite présidentielle française", year: "1983", type: "État", image: "https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&q=80&w=800" },
      { id: 3, title: "Accords de Kribi", year: "1994", type: "Traités", image: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&q=80&w=800" },
      { id: 4, title: "Conférence ministérielle", year: "1988", type: "Archives", image: "https://images.unsplash.com/photo-1505373633519-2169b2d39860?auto=format&fit=crop&q=80&w=800" }
    ]
  }
};

export default function ArchiveDetail() {
  const [match, params] = useRoute("/archives/:id");
  const collection = params ? COLLECTIONS_DATA[params.id] : null;
  const [selectedImage, setSelectedImage] = useState<any>(null);

  if (!collection) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Collection non trouvée</h1>
        <Link href="/archives" className="text-[#0A8A43] font-bold flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Retour aux archives
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col">
      <Header />

      <main className="flex-1 pb-24">
        {/* HERO SECTION */}
        <section className="relative h-[60vh] flex items-end">
          <div className="absolute inset-0 z-0">
             <img src={collection.heroImage} className="w-full h-full object-cover" alt={collection.title} />
             <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
          </div>
          
          <div className="relative z-10 max-w-[1280px] mx-auto px-4 lg:px-8 pb-16 w-full text-white">
             <Link href="/archives" className="inline-flex items-center gap-2 text-white/70 hover:text-white mb-8 text-xs font-bold tracking-widest uppercase transition-colors">
                <ArrowLeft className="w-4 h-4" /> Retour aux collections
             </Link>
             <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                <div>
                   <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#E8C21A] text-[#1D2939] rounded-full mb-4">
                      <History className="w-3 h-3" />
                      <span className="text-[10px] font-black tracking-widest uppercase">{collection.period}</span>
                   </div>
                   <h1 className="text-5xl lg:text-7xl font-black tracking-tighter mb-4">{collection.title}</h1>
                   <p className="text-white/80 text-lg max-w-2xl font-serif italic">{collection.description}</p>
                </div>
                <div className="flex gap-4">
                   <button className="p-4 bg-white/10 backdrop-blur rounded-2xl hover:bg-white/20 transition-all border border-white/10">
                      <Share2 className="w-5 h-5" />
                   </button>

                </div>
             </div>
          </div>
        </section>

        {/* GALLERY GRID */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-20">
           <div className="flex items-center justify-between mb-12">
              <div>
                 <h2 className="text-2xl font-black text-[#1D2939] flex items-center gap-3">
                    <Camera className="w-6 h-6 text-[#0A8A43]" />
                    Galerie Exposable
                 </h2>
                 <p className="text-gray-400 text-sm font-bold tracking-widest uppercase mt-2">Détails et Documents Indexés</p>
              </div>
              <div className="hidden md:flex items-center gap-4 text-xs font-bold text-gray-400">
                 <span className="flex items-center gap-1"><Tag className="w-3 h-3" /> Historique</span>
                 <span className="flex items-center gap-1"><ArchiveIcon className="w-3 h-3" /> Authentifié</span>
              </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {collection.items.map((item: any) => (
                 <motion.div 
                   key={item.id}
                   whileHover={{ y: -10 }}
                   className="group cursor-pointer"
                   onClick={() => setSelectedImage(item)}
                 >
                    <div className="relative aspect-[4/5] rounded-[2rem] overflow-hidden mb-6 shadow-xl border border-gray-100">
                       <img src={item.image} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={item.title} />
                       <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                          <Maximize2 className="w-10 h-10 text-white" />
                       </div>
                       <div className="absolute top-4 left-4">
                          <span className="px-3 py-1 bg-white/90 backdrop-blur rounded text-[9px] font-black text-[#1D2939] tracking-widest uppercase">{item.type}</span>
                       </div>
                    </div>
                    <div className="flex items-center justify-between">
                       <div>
                          <h4 className="font-black text-[#1D2939] mb-1">{item.title}</h4>
                          <p className="text-xs text-[#0A8A43] font-bold tracking-widest">{item.year}</p>
                       </div>
                       <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-[#0A8A43] transition-colors" />
                    </div>
                 </motion.div>
              ))}
           </div>

           {/* CALL TO ACTION */}
           <div className="mt-20 p-12 bg-[#F8F9FA] rounded-[3rem] border border-gray-100 text-center">
              <History className="w-12 h-12 text-[#E8C21A] mx-auto mb-6" />
              <h3 className="text-2xl font-black text-[#1D2939] mb-4">Besoin d'approfondir la recherche ?</h3>
              <p className="text-gray-500 max-w-xl mx-auto mb-8 font-serif italic text-lg">
                 "Ces clichés ne sont qu'un fragment de notre mémoire. Accédez à l'intégralité des journaux imprimés pour retrouver les récits, analyses et contextes originaux de l'époque."
              </p>
              <Link href="/kiosque/archives" className="inline-flex items-center gap-3 px-10 py-5 bg-[#1D2939] text-white text-xs font-black tracking-widest rounded-2xl hover:bg-black transition-all shadow-xl shadow-black/10">
                 CONSULTER LES PDF DE CETTE ÉPOQUE <ArrowRight className="w-4 h-4" />
              </Link>
           </div>
        </section>
      </main>

      {/* FULL SCREEN MODAL */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-10 cursor-zoom-out"
            onClick={() => setSelectedImage(null)}
          >
             <div className="relative max-w-5xl w-full h-[80vh]">
                <img src={selectedImage.image} className="w-full h-full object-contain" alt={selectedImage.title} />
             </div>
             <div className="mt-8 text-center text-white">
                <h3 className="text-2xl font-black mb-2">{selectedImage.title}</h3>
                <p className="text-[#E8C21A] font-bold tracking-widest uppercase">{selectedImage.type} • {selectedImage.year}</p>
             </div>
             <button 
               className="absolute top-10 right-10 text-white/50 hover:text-white"
               onClick={() => setSelectedImage(null)}
             >
                FERMER [X]
             </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
