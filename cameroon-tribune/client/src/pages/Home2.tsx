import { Clock, ChevronRight, Play, FileText, TrendingUp, MapPin, Flame, Pen, Briefcase, Scale, CloudSun, Camera, Crown, Lock, Trophy, Palette, Mail, Star, Newspaper, Users, ArrowRight } from "lucide-react";
import Header from "@/components/Header";
import BreakingNews from "@/components/BreakingNews";
import Footer from "@/components/Footer";
import { Link } from "wouter";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ScrollReveal";

/**
 * HOMEPAGE VARIANTE 2 — Standards professionnels + Animations scroll
 * Toutes les sections animées avec ScrollReveal / StaggerContainer
 */

const HERO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp";
const ECO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-economie-4nueLyZZJmfjdpjgdLiBzV.webp";
const SOCIETE_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-societe-YcFm6ghBBRafnyG5YPqUmX.webp";
const KIOSQUE_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/kiosque-epaper-4bRRyzwxbSmgvnda4noJ85.webp";

function PremiumBadge({ size = "sm" }: { size?: "sm" | "md" | "lg" }) {
  if (size === "lg") {
    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#E8C21A] text-white text-[11px] font-bold tracking-wider rounded shadow-sm">
        <Crown className="w-3.5 h-3.5" /> PREMIUM
      </span>
    );
  }
  if (size === "md") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#E8C21A]/15 text-[#B8960A] text-[11px] font-bold tracking-wider rounded">
        <Crown className="w-3.5 h-3.5" /> PREMIUM
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A]/15 text-[#B8960A] text-[9px] font-bold tracking-wider rounded">
      <Crown className="w-2.5 h-2.5" /> PREMIUM
    </span>
  );
}

export default function Home2() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />
      <BreakingNews />

      <main className="flex-1">

        {/* ═══════════════════════════════════════════════════════
            SECTION 1: HERO — Article Principal pleine largeur — PREMIUM
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeUp" duration={0.7}>
          <section className="max-w-[1280px] mx-auto px-4 lg:px-8 pt-8 pb-6">
            <Link href="/article" className="group block">
              <div className="relative overflow-hidden rounded-xl bg-gray-100 aspect-[16/9] mb-5">
                <img
                  src={HERO_IMG}
                  alt="Article principal"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <PremiumBadge size="lg" />
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-10">
                  <span className="inline-block px-3 py-1 bg-[#066833] text-white text-[11px] font-bold tracking-wider rounded mb-3">
                    PRÉSIDENTIEL
                  </span>
                  <h2 className="text-2xl sm:text-3xl lg:text-[42px] font-bold text-white leading-tight mb-3 font-serif">
                    Cameroun - Vatican : Le pape Léon XIV attendu à Yaoundé du 15 au 18 avril 2026
                  </h2>
                  <p className="text-white/80 text-base max-w-3xl leading-relaxed hidden sm:block">
                    Le souverain pontife répondra à l'invitation du Président de la République, Paul Biya. Une visite apostolique historique qui marquera le renforcement des liens entre le Saint-Siège et l'État du Cameroun.
                  </p>
                  <div className="flex items-center gap-3 mt-4 text-white/60 text-sm">
                    <span>Par Jean Francis Belibi</span>
                    <span>|</span>
                    <span>26 Fév 2026</span>
                    <span>|</span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> 4 min de lecture</span>
                  </div>
                </div>
                <div className="absolute bottom-4 right-4 lg:bottom-6 lg:right-6">
                  <div className="w-9 h-9 bg-[#E8C21A]/90 rounded-full flex items-center justify-center shadow-lg">
                    <Lock className="w-4 h-4 text-white" />
                  </div>
                </div>
              </div>
            </Link>
          </section>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            SECTION 2: Info secondaire + 3 articles rapides
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 pb-6">
          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-3 gap-5" staggerDelay={0.12}>
            <StaggerItem variant="fadeUp" className="lg:col-span-2">
              <Link href="/article" className="group block">
                <div className="bg-gray-100 rounded-lg overflow-hidden aspect-[21/8] mb-3">
                  <img src={ECO_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-500" />
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[11px] font-bold text-[#0A8A43] tracking-wider">ÉCONOMIE</span>
                </div>
                <h3 className="text-xl font-bold text-[#1D2939] mb-1 group-hover:text-[#0A8A43] transition-colors font-serif">
                  MC14 : Cameroun prêt à accueillir les délégués de l'OMC
                </h3>
                <p className="text-sm text-[#667085]">Il y a 2 heures</p>
              </Link>
            </StaggerItem>
            <StaggerItem variant="fadeRight">
              <div className="flex flex-col gap-0 divide-y divide-gray-100">
                {[
                  { rubric: "SOCIÉTÉ", title: "Journée mondiale de l'eau : Actions de sensibilisation dans les écoles", time: "Il y a 3h", premium: false },
                  { rubric: "INTERNATIONAL", title: "Sommet UA : Le Cameroun plaide pour la réforme du Conseil de sécurité", time: "Il y a 4h", premium: true },
                  { rubric: "RÉGIONS", title: "Douala : Le nouveau terminal de l'aéroport inauguré", time: "Il y a 5h", premium: false },
                ].map((item, i) => (
                  <Link href="/article" key={i} className="group py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold text-[#667085] tracking-wider">{item.rubric}</span>
                      {item.premium && <PremiumBadge />}
                    </div>
                    <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{item.title}</h4>
                    <p className="text-xs text-[#667085] mt-1">{item.time}</p>
                  </Link>
                ))}
              </div>
            </StaggerItem>
          </StaggerContainer>
        </section>

        {/* Pub Leaderboard */}
        <ScrollReveal variant="fadeIn" delay={0.1}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <p className="text-[9px] text-gray-400 uppercase tracking-widest text-center mb-1">Publicité</p>
            <div className="bg-[#F8F8F5] border border-dashed border-gray-200 rounded h-[90px] flex items-center justify-center">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest">Espace publicitaire — Leaderboard 970 × 90</span>
            </div>
          </div>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            SECTION 3: À LA UNE DU JOUR
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeUp" duration={0.6}>
          <section className="bg-[#066833] py-8">
            <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
              <h2 className="text-white font-bold text-center text-lg mb-6 flex items-center justify-center gap-2">
                <Newspaper className="w-5 h-5" /> À LA UNE DU JOUR
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                <div className="bg-white rounded-lg overflow-hidden max-w-sm mx-auto lg:mx-0 shadow-xl">
                  <Link href="/kiosque">
                    <img src={KIOSQUE_IMG} alt="Édition du jour" className="w-full hover:opacity-95 transition-opacity" />
                  </Link>
                </div>
                <div className="text-white text-center lg:text-left">
                  <h3 className="text-2xl font-bold mb-2 font-serif">Cameroon Tribune</h3>
                  <p className="text-green-100 text-sm mb-1">N° 12.845 — Mardi 25 Mars 2026</p>
                  <p className="text-green-200 text-sm leading-relaxed mb-6 max-w-md">
                    Retrouvez l'édition complète du jour en version numérique. Lisez le journal comme si vous l'aviez entre les mains, sur votre téléphone, tablette ou ordinateur.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                    <Link href="/subscription" className="inline-flex items-center justify-center px-6 py-3 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold text-sm rounded transition-colors">
                      S'ABONNER — 26 250 FCFA / 6 mois
                    </Link>
                    <Link href="/kiosque" className="inline-flex items-center justify-center px-6 py-3 bg-white/10 border border-white/30 text-white font-bold text-sm rounded hover:bg-white/20 transition-colors">
                      Acheter ce numéro — 400 FCFA
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            SECTION 4: LES PLUS LUS
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          <ScrollReveal variant="fadeUp">
            <h2 className="text-xl font-black text-[#1D2939] uppercase tracking-wider mb-6 flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#F21F26]" /> LES PLUS LUS
            </h2>
          </ScrollReveal>
          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-2 gap-0 divide-y lg:divide-y-0" staggerDelay={0.08}>
            {[
              { num: 1, rubric: "SOCIÉTÉ", color: "#0A8A43", title: "Autoroute Yaoundé-Douala : La phase 2 lancée officiellement ce matin", premium: true },
              { num: 2, rubric: "SPORTS", color: "#F21F26", title: "Éliminatoires Coupe du Monde : Victoire décisive des Lions Indomptables", premium: false },
              { num: 3, rubric: "ÉCONOMIE", color: "#0A8A43", title: "Loi de Finances 2026 : Ce qui change pour les entreprises locales", premium: true },
              { num: 4, rubric: "POLITIQUE", color: "#066833", title: "Session parlementaire : Les grands enjeux des débats à l'Assemblée", premium: false },
              { num: 5, rubric: "ÉDUCATION", color: "#1FA9E1", title: "Examens officiels : Le calendrier réaménagé par le MINESEC", premium: false },
              { num: 6, rubric: "INTERNATIONAL", color: "#1FA9E1", title: "Coopération Cameroun-Chine : Nouveaux accords signés à Pékin", premium: true },
            ].map((item) => (
              <StaggerItem key={item.num} variant="fadeUp">
                <Link href="/article" className="group flex items-start gap-5 py-5 first:pt-0 px-0 lg:odd:pr-8 lg:even:pl-8 lg:even:border-l lg:even:border-gray-100">
                  <span className="text-4xl font-black text-[#E4E7EC] group-hover:text-[#0A8A43] transition-colors leading-none w-10 flex-shrink-0 text-center">
                    {item.num}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-bold tracking-wider" style={{ color: item.color }}>{item.rubric}</span>
                      {item.premium && <PremiumBadge />}
                    </div>
                    <h3 className="text-base font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">
                      {item.title}
                    </h3>
                  </div>
                  {item.premium && <Lock className="w-4 h-4 text-[#B8960A] flex-shrink-0 mt-1" />}
                </Link>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>

        {/* ═══════════════════════════════════════════════════════
            SECTION 5: INFORMATIONS EN CONTINU
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeIn">
          <section className="bg-[#F8F8F5] border-y border-gray-200">
            <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                  <div className="w-2 h-2 bg-[#F21F26] rounded-full animate-pulse" />
                  INFORMATIONS EN CONTINU
                </h2>
                <span className="text-sm text-[#667085]">Mardi 25 Mars 2026</span>
              </div>
              <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-5" staggerDelay={0.12}>
                {[
                  {
                    time: "10:30",
                    rubric: "DIPLOMATIE",
                    title: "Le ministre des Affaires étrangères reçoit l'ambassadeur du Maroc",
                    desc: "Une rencontre axée sur le renforcement de la coopération bilatérale et les échanges commerciaux.",
                    premium: false,
                  },
                  {
                    time: "09:48",
                    rubric: "ÉCONOMIE",
                    title: "La BEAC maintient son taux directeur à 4,50%",
                    desc: "Le Comité de politique monétaire de la Banque centrale justifie cette décision par la maîtrise de l'inflation.",
                    premium: true,
                  },
                  {
                    time: "09:15",
                    rubric: "SÉCURITÉ",
                    title: "Les forces de défense renforcent le dispositif à l'Extrême-Nord",
                    desc: "Nouvelles mesures de sécurisation des frontières face aux récentes incursions isolées.",
                    premium: false,
                  },
                ].map((item, i) => (
                  <StaggerItem key={i} variant="scaleIn">
                    <Link href="/article" className="group block bg-white rounded-lg p-5 border border-gray-200 hover:border-[#0A8A43] hover:shadow-sm transition-all">
                      <div className="flex items-center gap-2 mb-2">
                        <time className="text-sm font-black text-[#F21F26]">{item.time}</time>
                        <span className="text-[10px] font-bold text-[#667085] tracking-wider">{item.rubric}</span>
                        {item.premium && <PremiumBadge />}
                      </div>
                      <h3 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-2 group-hover:text-[#0A8A43] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#667085] leading-relaxed mb-3">{item.desc}</p>
                      <span className="text-[#0A8A43] text-sm font-bold group-hover:underline">Lire la suite →</span>
                    </Link>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </section>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            SECTION 6: POLITIQUE | ÉCONOMIE (2 colonnes)
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-2 gap-10" staggerDelay={0.15}>
            {/* POLITIQUE */}
            <StaggerItem variant="fadeLeft">
              <div>
                <div className="flex items-center justify-between mb-5 pb-3 border-b-3 border-[#066833]">
                  <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                    <span className="w-1 h-5 bg-[#066833] rounded-full" /> POLITIQUE
                  </h2>
                  <Link href="/politique" className="text-sm font-bold text-[#667085] hover:text-[#066833] transition-colors">Tout voir →</Link>
                </div>
                <Link href="/article" className="group block mb-5">
                  <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video mb-3">
                    <img src={HERO_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="inline-block px-2.5 py-0.5 bg-[#066833] text-white text-[10px] font-bold tracking-wider rounded">PARLEMENT</span>
                      <PremiumBadge size="lg" />
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#066833] transition-colors font-serif">
                    Ouverture de la session ordinaire de mars à l'Assemblée Nationale
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-[#667085]">
                    <span>24 Fév 2026</span>
                    <span className="flex items-center gap-0.5 text-[#B8960A] font-bold ml-auto"><Lock className="w-3 h-3" /> Abonnés</span>
                  </div>
                </Link>
                <div className="space-y-0 divide-y divide-gray-100">
                  {[
                    { title: "Sénat : Le président Cavaye Yeguié Djibril de retour au perchoir", date: "23 Fév 2026", premium: false },
                    { title: "Gouvernance locale : Nouveaux préfets installés dans la région de l'Est", date: "22 Fév 2026", premium: true },
                  ].map((a, i) => (
                    <Link href="/article" key={i} className="group flex items-center gap-2 py-3">
                      <div className="flex-1">
                        <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#066833] transition-colors">{a.title}</h4>
                        <p className="text-xs text-[#667085] mt-1">{a.date}</p>
                      </div>
                      {a.premium && <Crown className="w-3.5 h-3.5 text-[#B8960A] flex-shrink-0" />}
                    </Link>
                  ))}
                </div>
              </div>
            </StaggerItem>

            {/* ÉCONOMIE */}
            <StaggerItem variant="fadeRight">
              <div>
                <div className="flex items-center justify-between mb-5 pb-3 border-b-3 border-[#0A8A43]">
                  <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                    <span className="w-1 h-5 bg-[#0A8A43] rounded-full" /> ÉCONOMIE
                  </h2>
                  <Link href="/economie" className="text-sm font-bold text-[#667085] hover:text-[#0A8A43] transition-colors">Tout voir →</Link>
                </div>
                <Link href="/article" className="group block mb-5">
                  <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video mb-3">
                    <img src={ECO_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                    <span className="absolute top-3 left-3 inline-block px-2.5 py-0.5 bg-[#0A8A43] text-white text-[10px] font-bold tracking-wider rounded">INFRASTRUCTURES</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#0A8A43] transition-colors font-serif">
                    Port de Kribi : De nouveaux terminaux pour booster la compétitivité
                  </h3>
                  <p className="text-sm text-[#667085]">Aujourd'hui, 08:00</p>
                </Link>
                <div className="space-y-0 divide-y divide-gray-100">
                  {[
                    { title: "Filière Cacao : Les producteurs bénéficient d'une prime de qualité exceptionnelle", date: "Hier", premium: true },
                    { title: "Start-ups : Le gouvernement lance un fonds d'amorçage de 5 milliards", date: "Hier", premium: false },
                  ].map((a, i) => (
                    <Link href="/article" key={i} className="group flex items-center gap-2 py-3">
                      <div className="flex-1">
                        <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{a.title}</h4>
                        <p className="text-xs text-[#667085] mt-1">{a.date}</p>
                      </div>
                      {a.premium && <Crown className="w-3.5 h-3.5 text-[#B8960A] flex-shrink-0" />}
                    </Link>
                  ))}
                </div>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </section>

        {/* ═══════════════════════════════════════════════════════
            SECTION 7: SOCIÉTÉ — Pleine largeur
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeUp">
          <section className="max-w-[1280px] mx-auto px-4 lg:px-8 pb-8">
            <div className="flex items-center justify-between mb-5 pb-3 border-b-3 border-[#0A8A43]">
              <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                <span className="w-1 h-5 bg-[#0A8A43] rounded-full" /> SOCIÉTÉ
              </h2>
              <Link href="/societe" className="text-sm font-bold text-[#667085] hover:text-[#0A8A43] transition-colors">Tout voir →</Link>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5">
                <Link href="/article" className="group block">
                  <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video mb-3">
                    <img src={SOCIETE_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                    <span className="absolute top-3 left-3 inline-block px-2.5 py-0.5 bg-[#F21F26] text-white text-[10px] font-bold tracking-wider rounded">SANTÉ PUBLIQUE</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#0A8A43] transition-colors font-serif">
                    Campagne nationale de vaccination : Bilan positif dans le Septentrion
                  </h3>
                  <p className="text-sm text-[#667085]">25 Fév 2026</p>
                </Link>
              </div>
              <div className="lg:col-span-7 flex flex-col gap-0 divide-y divide-gray-100">
                {[
                  { title: "Mobilité urbaine : De nouveaux bus attendus pour le réseau de transport de Douala", date: "24 Fév 2026", premium: false },
                  { title: "Éducation : Les préparatifs des examens de fin d'année s'accélèrent", date: "23 Fév 2026", premium: true },
                  { title: "Environnement : Le Cameroun renforce sa politique de gestion des déchets plastiques", date: "22 Fév 2026", premium: false },
                  { title: "Logement social : 5 000 nouveaux logements prévus dans les grandes villes", date: "21 Fév 2026", premium: false },
                ].map((a, i) => (
                  <Link href="/article" key={i} className="group flex items-center gap-2 py-4 first:pt-0 last:pb-0">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {a.premium && <PremiumBadge />}
                      </div>
                      <h4 className="text-[15px] font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{a.title}</h4>
                      <p className="text-xs text-[#667085] mt-1">{a.date}</p>
                    </div>
                    {a.premium && <Lock className="w-3.5 h-3.5 text-[#B8960A] flex-shrink-0" />}
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* Pub 970x90 */}
        <ScrollReveal variant="fadeIn" delay={0.1}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <p className="text-[9px] text-gray-400 uppercase tracking-widest text-center mb-1">Publicité</p>
            <div className="bg-[#F8F8F5] border border-dashed border-gray-200 rounded h-[90px] flex items-center justify-center">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest">Espace publicitaire — 970 × 90</span>
            </div>
          </div>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            SECTION 8: RÉGIONS DU CAMEROUN
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <ScrollReveal variant="fadeUp">
            <div className="bg-[#066833] rounded-t-lg px-6 py-3 flex items-center justify-between">
              <h2 className="text-white font-bold text-base uppercase tracking-wider flex items-center gap-2">
                <MapPin className="w-4 h-4" /> RÉGIONS DU CAMEROUN
              </h2>
              <Link href="/regions" className="text-white/80 text-sm font-bold hover:text-white transition-colors">Toutes les régions →</Link>
            </div>
          </ScrollReveal>
          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-5" staggerDelay={0.08}>
            {[
              { region: "CENTRE", title: "Yaoundé : Lancement de l'opération coup de poing d'hygiène et salubrité." },
              { region: "LITTORAL", title: "Douala : Le PAD enregistre des performances records au premier trimestre." },
              { region: "OUEST", title: "Bafoussam : Le festival culturel des arts patrimoniaux bat son plein." },
              { region: "EXTRÊME-NORD", title: "Maroua : Distribution d'intrants agricoles aux paysans pour la saison." },
              { region: "SUD", title: "Ebolowa : Le bitumage de la route transfrontalière s'achève ce mois." },
              { region: "NORD-OUEST", title: "Bamenda : Reprise progressive des activités scolaires et commerciales." },
            ].map((item, i) => (
              <StaggerItem key={i} variant="scaleIn">
                <Link href="/article" className="group block border border-dashed border-[#0A8A43]/40 rounded-lg p-5 hover:border-[#0A8A43] hover:shadow-sm transition-all bg-white">
                  <h3 className="text-sm font-black text-[#0A8A43] uppercase tracking-wider mb-2">{item.region}</h3>
                  <p className="text-sm text-[#1D2939] leading-relaxed mb-3">{item.title}</p>
                  <span className="text-[#0A8A43] text-sm font-bold group-hover:underline">LIRE →</span>
                </Link>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>

        {/* ═══════════════════════════════════════════════════════
            SECTION 9: ÉDITORIAL DU JOUR + TRIBUNES & OPINIONS
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-12 gap-10" staggerDelay={0.15}>
            {/* Éditorial du Jour */}
            <StaggerItem variant="fadeLeft" className="lg:col-span-7">
              <div className="border-l-4 border-[#E8C21A] pl-6">
                <div className="flex items-center gap-2 mb-4">
                  <span className="inline-block px-3 py-1 bg-[#F21F26] text-white text-[10px] font-bold tracking-wider rounded">ÉDITORIAL DU JOUR</span>
                  <PremiumBadge size="md" />
                </div>
                <h3 className="text-2xl font-bold text-[#1D2939] font-serif mb-4 leading-snug">
                  Pari gagnant sur la jeunesse
                </h3>
                <p className="text-[#475467] leading-relaxed mb-5 max-w-3xl">
                  Le crachin qui nappe les rues de Yaoundé d'une fine gelée en ce matin, n'a pas refroidi l'ardeur de notre jeunesse. Les récents investissements dans la formation professionnelle prouvent que la nation mise sur son atout le plus précieux pour l'émergence...
                </p>
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center text-sm font-bold text-[#475467]">MC</div>
                  <div>
                    <p className="font-bold text-[#1D2939]">Par Marie Claire Nnana</p>
                    <p className="text-sm text-[#667085]">Directeur Général de la SOPECAM</p>
                  </div>
                </div>
                <Link href="/article" className="inline-flex items-center gap-1 px-4 py-2 border border-[#0A8A43] text-[#0A8A43] font-bold text-sm rounded hover:bg-[#0A8A43] hover:text-white transition-colors">
                  Lire l'éditorial →
                </Link>
              </div>
            </StaggerItem>

            {/* Tribunes & Opinions */}
            <StaggerItem variant="fadeRight" className="lg:col-span-5">
              <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider mb-4 pb-3 border-b-2 border-[#0A8A43]">
                TRIBUNES & OPINIONS
              </h2>
              <div className="space-y-0 divide-y divide-gray-100">
                {[
                  { title: "L'intégration numérique, moteur de la ZLECAf", author: "Par Dr. Etoa, Économiste", date: "24 Fév 2026", premium: true },
                  { title: "Climat : Il est temps de valoriser le bassin du Congo", author: "Par Jean-Pierre B.", date: "22 Fév 2026", premium: false },
                  { title: "Repenser le financement de nos universités d'État", author: "Par Pr. Tabi, Universitaire", date: "20 Fév 2026", premium: true },
                ].map((a, i) => (
                  <Link href="/article" key={i} className="group block py-4 first:pt-0">
                    <div className="flex items-center gap-2 mb-1">
                      {a.premium && <PremiumBadge />}
                    </div>
                    <h4 className="text-base font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{a.title}</h4>
                    <p className="text-sm text-[#667085] mt-1">{a.author} | {a.date}</p>
                  </Link>
                ))}
              </div>
            </StaggerItem>
          </StaggerContainer>
        </section>

        {/* ═══════════════════════════════════════════════════════
            SECTION 10: MULTIMÉDIA — PHOTOS & VIDÉOS (fond sombre)
        ═══════════════════════════════════════════════════════ */}
        <section className="bg-[#1D2939]">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <ScrollReveal variant="fadeUp">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-white font-bold text-lg uppercase tracking-wider flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[#1FA9E1]" /> MULTIMÉDIA — PHOTOS & VIDÉOS
                </h2>
                <span className="text-[#1FA9E1] text-sm font-bold cursor-pointer hover:underline">Tout voir →</span>
              </div>
            </ScrollReveal>
            <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-4" staggerDelay={0.1}>
              {[
                { title: "Investiture du nouveau bureau de l'Assemblée Nationale", duration: "02:34", type: "video", img: HERO_IMG, href: "/multimedia" },
                { title: "Sommet Africa Climate Week : le Cameroun prend la parole", duration: "05:12", type: "video", img: ECO_IMG, href: "/multimedia" },
                { title: "Journée de la Jeunesse 2026 à Yaoundé", duration: "", type: "photo", img: SOCIETE_IMG, href: "/multimedia" },
                { title: "Exposition d'art contemporain au Musée National", duration: "", type: "photo", img: KIOSQUE_IMG, href: "/multimedia" },
              ].map((item, i) => (
                <StaggerItem key={i} variant="scaleIn">
                  <Link href={item.href} className="group block">
                    <div className="relative overflow-hidden rounded-lg bg-gray-700 aspect-video mb-2">
                      <img src={item.img} alt="" className="w-full h-full object-cover opacity-70 group-hover:opacity-90 transition-opacity" />
                      {item.type === "video" ? (
                        <>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-12 h-12 bg-[#F21F26] rounded-full flex items-center justify-center">
                              <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                            </div>
                          </div>
                          <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-black/70 text-white text-[11px] font-bold rounded">
                            {item.duration}
                          </div>
                        </>
                      ) : (
                        <div className="absolute top-2 left-2 px-2 py-0.5 bg-white/20 backdrop-blur-sm text-white text-[10px] font-bold rounded flex items-center gap-1">
                          <Camera className="w-3 h-3" /> Photo
                        </div>
                      )}
                    </div>
                    <h4 className="text-white text-sm font-medium leading-snug group-hover:text-[#1FA9E1] transition-colors">{item.title}</h4>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════
            SECTION 10b: PERSONNALITÉS DANS L'ACTUALITÉ
        ═══════════════════════════════════════════════════════ */}
        <section className="border-y border-gray-200 bg-white">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <ScrollReveal variant="fadeUp">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1.5 h-8 bg-[#E8C21A] rounded-full" />
                <h2 className="text-2xl font-bold text-[#1D2939]">Personnalités dans l'actualité</h2>
                <div className="flex-1 h-px bg-gray-200" />
                <Link href="/personnalites" className="text-sm font-bold text-[#B8960A] hover:text-[#E8C21A] flex items-center gap-1 transition-colors">
                  Toutes les personnalités <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>

            {/* Grille de 4 personnalites */}
            <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 mb-6" staggerDelay={0.1}>
              {[
                {
                  name: "Paul Biya",
                  title: "Président de la République",
                  tag: "PRÉSIDENTIEL",
                  tagColor: "#066833",
                  context: "Audience avec le Nonce apostolique",
                  articles: 42,
                  img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face",
                  slug: "paul-biya"
                },
                {
                  name: "Théodore Datouo",
                  title: "Président de l'Assemblée nationale",
                  tag: "POLITIQUE",
                  tagColor: "#066833",
                  context: "Élu avec 133 votes au bureau permanent",
                  articles: 18,
                  img: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face",
                  slug: "theodore-datouo"
                },
                {
                  name: "Aboubakary Abdoulaye",
                  title: "Président du Sénat",
                  tag: "POLITIQUE",
                  tagColor: "#066833",
                  context: "Nouvelles ambitions pour le Sénat",
                  articles: 15,
                  img: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&h=200&fit=crop&crop=face",
                  slug: "aboubakary-abdoulaye"
                },
                {
                  name: "Joseph Dion Ngute",
                  title: "Premier Ministre",
                  tag: "GOUVERNEMENT",
                  tagColor: "#0A8A43",
                  context: "Comité interministériel sur la MC14",
                  articles: 28,
                  img: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&h=200&fit=crop&crop=face",
                  slug: "joseph-dion-ngute"
                },
              ].map((person, i) => (
                <StaggerItem key={i} variant="fadeUp">
                  <Link href={`/personnalite/${person.slug}`} className="group block">
                    <div className="bg-[#FAFAF7] rounded-lg border border-gray-200 p-4 hover:shadow-md hover:border-[#E8C21A]/40 transition-all duration-300 h-full">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="relative flex-shrink-0">
                          <img
                            src={person.img}
                            alt={person.name}
                            className="w-12 h-12 rounded-full object-cover border-2 border-gray-100 group-hover:border-[#E8C21A] transition-colors"
                          />
                          <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-[#0A8A43] rounded-full border-2 border-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold text-[#1D2939] leading-tight group-hover:text-[#066833] transition-colors truncate">
                            {person.name}
                          </h4>
                          <p className="text-[10px] text-[#667085] leading-snug mt-0.5 truncate">{person.title}</p>
                        </div>
                      </div>
                      <span className="inline-block px-1.5 py-0.5 text-[9px] font-bold tracking-wider rounded mb-2" style={{ backgroundColor: `${person.tagColor}10`, color: person.tagColor }}>
                        {person.tag}
                      </span>
                      <p className="text-[12px] text-[#475467] leading-relaxed line-clamp-2 mb-3">{person.context}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <span className="text-[10px] text-[#667085] flex items-center gap-1"><FileText className="w-3 h-3" /> {person.articles} articles</span>
                        <span className="text-[10px] font-bold text-[#B8960A] group-hover:text-[#E8C21A] transition-colors">Profil <ChevronRight className="w-3 h-3 inline" /></span>
                      </div>
                    </div>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>

            {/* Tags personnalites supplementaires */}
            <ScrollReveal variant="fadeIn" delay={0.2}>
              <div className="bg-[#FAFAF7] rounded-lg border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-[#667085]" />
                  <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">Également cités cette semaine</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Louis Paul Motaze", "Ferdinand Ngoh Ngoh", "Narcisse Mouelle Kombi",
                    "Samuel Eto'o", "Judith Yah Sunday", "Alamine Ousmane Mey"
                  ].map((name, i) => (
                    <Link
                      key={i}
                      href="/personnalites"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#E8C21A]/10 border border-gray-200 hover:border-[#E8C21A]/30 rounded-full text-[11px] font-medium text-[#475467] hover:text-[#1D2939] transition-all"
                    >
                      <div className="w-4 h-4 rounded-full bg-gradient-to-br from-[#0A8A43]/20 to-[#066833]/20 flex items-center justify-center text-[8px] font-bold text-[#066833]">
                        {name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                      {name}
                    </Link>
                  ))}
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════
            SECTION 11: SPORTS | CULTURE (2 colonnes)
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-2 gap-10" staggerDelay={0.15}>
            {/* SPORTS */}
            <StaggerItem variant="fadeLeft">
              <div>
                <div className="flex items-center justify-between mb-5 pb-3 border-b-3 border-[#0A8A43]">
                  <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-[#0A8A43]" /> SPORTS
                  </h2>
                  <Link href="/sports" className="text-sm font-bold text-[#667085] hover:text-[#0A8A43] transition-colors">Tout voir →</Link>
                </div>
                <Link href="/article" className="group block mb-5">
                  <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video mb-3">
                    <img src="https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=340&fit=crop" alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                    <span className="absolute top-3 left-3 inline-block px-2.5 py-0.5 bg-[#F21F26] text-white text-[10px] font-bold tracking-wider rounded">FOOTBALL</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#0A8A43] transition-colors font-serif">
                    Les Lions Indomptables se préparent pour la CAN 2027
                  </h3>
                  <p className="text-sm text-[#667085]">25 Fév 2026</p>
                </Link>
                <div className="space-y-0 divide-y divide-gray-100">
                  {[
                    { title: "MTN Elite One : Canon de Yaoundé reprend la tête du classement", date: "24 Fév 2026", premium: false },
                    { title: "Jeux Africains 2027 : le Cameroun multiplie les stages de préparation", date: "23 Fév 2026", premium: true },
                  ].map((a, i) => (
                    <Link href="/article" key={i} className="group flex items-center gap-2 py-3">
                      <div className="flex-1">
                        <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{a.title}</h4>
                        <p className="text-xs text-[#667085] mt-1">{a.date}</p>
                      </div>
                      {a.premium && <Crown className="w-3.5 h-3.5 text-[#B8960A] flex-shrink-0" />}
                    </Link>
                  ))}
                </div>
              </div>
            </StaggerItem>

            {/* CULTURE */}
            <StaggerItem variant="fadeRight">
              <div>
                <div className="flex items-center justify-between mb-5 pb-3 border-b-3 border-[#0A8A43]">
                  <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider flex items-center gap-2">
                    <Palette className="w-5 h-5 text-[#0A8A43]" /> CULTURE
                  </h2>
                  <Link href="/culture" className="text-sm font-bold text-[#667085] hover:text-[#0A8A43] transition-colors">Tout voir →</Link>
                </div>
                <Link href="/article" className="group block mb-5">
                  <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video mb-3">
                    <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=340&fit=crop" alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="inline-block px-2.5 py-0.5 bg-[#0A8A43] text-white text-[10px] font-bold tracking-wider rounded">LITTÉRATURE</span>
                      <PremiumBadge size="lg" />
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#0A8A43] transition-colors font-serif">
                    Littérature : le prix Renaudot décerné à un auteur camerounais
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-[#667085]">
                    <span>25 Fév 2026</span>
                    <span className="flex items-center gap-0.5 text-[#B8960A] font-bold ml-auto"><Lock className="w-3 h-3" /> Abonnés</span>
                  </div>
                </Link>
                <div className="space-y-0 divide-y divide-gray-100">
                  {[
                    { title: "Festival MASA 2026 : la délégation camerounaise distinguée à Abidjan", date: "24 Fév 2026", premium: false },
                    { title: "Musique : Locko en tournée européenne, hommage à Manu Dibango", date: "22 Fév 2026", premium: false },
                  ].map((a, i) => (
                    <Link href="/article" key={i} className="group block py-3">
                      <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{a.title}</h4>
                      <p className="text-xs text-[#667085] mt-1">{a.date}</p>
                    </Link>
                  ))}
                </div>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </section>

        {/* ═══════════════════════════════════════════════════════
            SECTION 12: NEWSLETTER + ABONNEMENT PREMIUM (fond vert)
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeUp">
          <section className="bg-[#066833]">
            <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Newsletter */}
                <div className="text-white">
                  <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
                    <Mail className="w-5 h-5" /> Restez informé(e) chaque matin
                  </h3>
                  <p className="text-green-100 text-sm leading-relaxed mb-5">
                    Recevez les titres du jour, l'éditorial et l'essentiel de l'actualité camerounaise et internationale directement dans votre boîte mail.
                  </p>
                  <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
                    <input
                      type="email"
                      placeholder="Votre adresse e-mail"
                      className="flex-1 px-4 py-3 rounded bg-white/10 text-white placeholder-green-200 border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/40 text-sm"
                    />
                    <button type="submit" className="px-6 py-3 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold text-sm rounded transition-colors">
                      S'inscrire
                    </button>
                  </form>
                </div>

                {/* Abonnement Premium */}
                <div className="text-white">
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Star className="w-5 h-5 text-[#E8C21A]" /> Abonnement Premium
                  </h3>
                  <ul className="space-y-2.5 mb-5">
                    {[
                      "Accès illimité à tous les articles",
                      "Journal PDF chaque matin dès 6h",
                      "Archives complètes depuis 1974",
                      "Expérience sans publicité intrusive",
                      "Newsletter exclusive abonnés",
                    ].map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-green-100">
                        <span className="text-[#E8C21A]">✓</span> {item}
                      </li>
                    ))}
                  </ul>
                  <Link href="/subscription" className="inline-flex items-center gap-1 px-5 py-3 bg-white text-[#066833] font-bold text-sm rounded hover:bg-green-50 transition-colors">
                    Découvrir les offres →
                  </Link>
                  <p className="text-green-200 text-sm mt-3">À partir de <strong className="text-white">26 250 FCFA</strong> / 6 mois</p>
                </div>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            SECTION 13: SERVICES
        ═══════════════════════════════════════════════════════ */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          <ScrollReveal variant="fadeUp">
            <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider mb-6 flex items-center gap-2">
              <span className="w-1 h-5 bg-[#0A8A43] rounded-full" /> SERVICES
            </h2>
          </ScrollReveal>
          <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-4" staggerDelay={0.1}>
            {[
              { icon: FileText, title: "Appels d'offres", desc: "Consultez les avis de marchés publics et privés", href: "/appels-offres" },
              { icon: Scale, title: "Annonces légales", desc: "Publications officielles et judiciaires", href: "/annonces-legales" },
              { icon: Briefcase, title: "Offres d'emploi", desc: "Les recrutements du secteur public et privé", href: "/emplois" },
              { icon: CloudSun, title: "Météo Cameroun", desc: "Prévisions pour les 10 régions du pays", href: "/regions" },
            ].map((s, i) => {
              const Icon = s.icon;
              return (
                <StaggerItem key={i} variant="scaleIn">
                  <Link href={s.href} className="group block bg-white border border-gray-200 rounded-lg p-5 text-center hover:border-[#0A8A43] hover:shadow-sm transition-all">
                    <div className="w-12 h-12 bg-[#F2F4F0] rounded-lg flex items-center justify-center mx-auto mb-3 group-hover:bg-[#0A8A43]/10 transition-colors">
                      <Icon className="w-6 h-6 text-[#0A8A43]" />
                    </div>
                    <h3 className="text-sm font-bold text-[#1D2939] mb-1">{s.title}</h3>
                    <p className="text-xs text-[#667085] leading-relaxed">{s.desc}</p>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </section>

        {/* Pub 728x90 */}
        <ScrollReveal variant="fadeIn" delay={0.1}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <p className="text-[9px] text-gray-400 uppercase tracking-widest text-center mb-1">Publicité</p>
            <div className="bg-[#F8F8F5] border border-dashed border-gray-200 rounded h-[90px] flex items-center justify-center">
              <span className="text-[10px] text-gray-400 uppercase tracking-widest">Espace publicitaire — 728 × 90</span>
            </div>
          </div>
        </ScrollReveal>

      </main>

      <ScrollReveal variant="fadeUp">
        <Footer />
      </ScrollReveal>
    </div>
  );
}
