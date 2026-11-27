const products = [
  {
    logo: "/manus-storage/logo-ct_0537d39f.png",
    name: "Cameroon Tribune",
    code: "CT",
    frequency: "Quotidien",
    description: "Le journal national de référence, couvrant l'actualité politique, économique et sociale du Cameroun depuis 1974.",
    // Fond blanc, bordure verte (couleur principale CT)
    headerBorderColor: "#1b5e20",
    codeBg: "bg-green-100 text-green-800",
    cardBorderColor: "#1b5e20",
  },
  {
    logo: "/manus-storage/logo-cbt_6e3f50dd.png",
    name: "Cameroon Business Today",
    code: "CBT",
    frequency: "Hebdomadaire",
    description: "L'actualité économique, financière et des affaires au Cameroun et en Afrique centrale.",
    // Fond blanc, bordure bleue (couleur principale CBT)
    headerBorderColor: "#1565c0",
    codeBg: "bg-blue-100 text-blue-800",
    cardBorderColor: "#1565c0",
  },
  {
    logo: "/manus-storage/logo-insider_3a23d834.png",
    name: "Cameroon Insider",
    code: "CI",
    frequency: "Bi-hebdomadaire",
    description: "L'analyse approfondie et le décryptage de l'actualité camerounaise et africaine.",
    // Fond blanc, bordure rouge (couleur principale Insider)
    headerBorderColor: "#b71c1c",
    codeBg: "bg-red-100 text-red-800",
    cardBorderColor: "#b71c1c",
  },
  {
    logo: "/manus-storage/logo-nyanga_c947eb4a.png",
    name: "Nyanga",
    code: "NY",
    frequency: "Mensuel",
    description: "Le magazine culture, art de vivre, mode et société du Cameroun. People's attitude.",
    // Fond blanc, bordure orange/or (couleur principale Nyanga)
    headerBorderColor: "#e65100",
    codeBg: "bg-orange-100 text-orange-800",
    cardBorderColor: "#e65100",
  },
  {
    logo: "/manus-storage/logo-weekend_5a348276.png",
    name: "Week-End Sports & Loisirs",
    code: "WSL",
    frequency: "Hebdomadaire",
    description: "Toute l'actualité sportive, les loisirs et les divertissements du week-end.",
    // Fond blanc, bordure rouge/vert (couleur principale Week-End)
    headerBorderColor: "#c62828",
    codeBg: "bg-red-100 text-red-800",
    cardBorderColor: "#c62828",
  },
];

export default function ProductsSection() {
  return (
    <section className="py-16 bg-gray-50">
      <div className="container">
        {/* Title */}
        <div className="text-center mb-12">
          <span className="inline-block text-xs font-bold tracking-widest uppercase text-green-600 mb-2">
            Nos produits presse
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mb-3">
            5 titres pour <span className="text-sopecam-red">tous les publics</span>
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto text-sm sm:text-base">
            La SOPECAM édite un portefeuille diversifié de publications numériques, couvrant
            l'information générale, l'économie, la culture et le sport.
          </p>
        </div>

        {/* Products grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((product) => (
            <div
              key={product.code}
              className="offer-card bg-white rounded-2xl overflow-hidden flex flex-col"
              style={{
                border: `2px solid ${product.cardBorderColor}`,
                boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                transition: "transform 160ms cubic-bezier(0.23,1,0.32,1), box-shadow 160ms cubic-bezier(0.23,1,0.32,1), border-color 160ms ease",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget;
                el.style.transform = "translateY(-5px)";
                el.style.boxShadow = `0 12px 32px ${product.cardBorderColor}33, 0 4px 12px rgba(0,0,0,0.10)`;
                el.style.borderColor = product.cardBorderColor;
                el.style.borderWidth = "3px";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget;
                el.style.transform = "translateY(0)";
                el.style.boxShadow = "0 2px 8px rgba(0,0,0,0.06)";
                el.style.borderColor = product.cardBorderColor;
                el.style.borderWidth = "2px";
              }}
            >
              {/* Header: fond blanc avec bordure basse colorée et logo centré */}
              <div
                className="px-5 py-6 flex items-center justify-center min-h-[120px] bg-white"
                style={{ borderBottom: `3px solid ${product.headerBorderColor}` }}
              >
                <img
                  src={product.logo}
                  alt={product.name}
                  className="max-h-20 max-w-[85%] w-auto object-contain"
                />
              </div>

              {/* Body */}
              <div className="p-5 flex flex-col flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full ${product.codeBg}`}>
                    {product.frequency}
                  </span>
                  <span className="text-xs text-gray-400 font-mono font-bold">
                    Code : {product.code}
                  </span>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed flex-1">{product.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Advertising formats teaser */}
        <div className="mt-12 bg-gradient-to-br from-green-900 via-green-800 to-green-700 rounded-2xl p-6 sm:p-8 text-white text-center relative overflow-hidden">
          {/* Decorative */}
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-28 h-28 bg-yellow-400/10 rounded-full -translate-x-1/2 translate-y-1/2 pointer-events-none" />

          <div className="relative z-10">
            <span className="inline-block bg-yellow-400 text-green-900 text-xs font-black px-4 py-1 rounded-full uppercase tracking-widest mb-3">
              Espace publicitaire
            </span>
            <h3 className="text-xl sm:text-2xl font-black mb-2">Vous souhaitez annoncer ?</h3>
            <p className="text-green-100 text-sm mb-5 max-w-lg mx-auto">
              Diffusez vos messages publicitaires sur nos plateformes et touchez une audience
              engagée de plus de <strong className="text-yellow-300">450 000 personnes</strong>.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {["Bandeau", "Visuel", "Vidéo", "Publi-reportage", "Offres spéciales"].map((f) => (
                <span
                  key={f}
                  className="text-xs bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-full font-semibold transition-colors border border-white/20"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
