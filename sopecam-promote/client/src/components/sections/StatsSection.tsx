import { Users, Eye, Globe, TrendingUp } from "lucide-react";

const stats = [
  {
    icon: Users,
    value: "450 000+",
    label: "Abonnés",
    sub: "sur toutes nos plateformes",
    color: "text-green-700",
    bg: "bg-green-50",
    border: "border-green-200",
  },
  {
    icon: Eye,
    value: "18 Millions",
    label: "Vues / mois",
    sub: "sur l'ensemble de nos publications",
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
  },
  {
    icon: Globe,
    value: "10+ Pays",
    label: "Couverture",
    sub: "Afrique, Europe, Amérique du Nord",
    color: "text-yellow-700",
    bg: "bg-yellow-50",
    border: "border-yellow-200",
  },
  {
    icon: TrendingUp,
    value: "5 000",
    label: "Impressions / post",
    sub: "engagement moyen par publication",
    color: "text-green-700",
    bg: "bg-green-50",
    border: "border-green-200",
  },
];

export default function StatsSection() {
  return (
    <section className="py-16 bg-white">
      <div className="container">
        {/* Title */}
        <div className="text-center mb-12">
          <span className="inline-block text-xs font-bold tracking-widest uppercase text-green-600 mb-2">
            Notre audience
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mb-3">
            Une présence digitale <span className="text-sopecam-green">de premier plan</span>
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto text-sm sm:text-base">
            La SOPECAM anime d'importantes communautés sur ses plateformes, couvrant tous les secteurs et centres d'intérêt.
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className={`offer-card rounded-2xl border ${stat.border} ${stat.bg} p-5 sm:p-6 flex flex-col items-center text-center`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 bg-white shadow-sm`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <div className={`text-xl sm:text-2xl font-black ${stat.color} mb-1`}>{stat.value}</div>
                <div className="text-sm font-bold text-gray-800 mb-1">{stat.label}</div>
                <div className="text-xs text-gray-500 leading-tight">{stat.sub}</div>
              </div>
            );
          })}
        </div>

        {/* Countries */}
        <div className="mt-10 text-center">
          <p className="text-sm text-gray-500 mb-3 font-medium">Suivie dans plus de 10 pays, dont :</p>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              { flag: "🇨🇲", name: "Cameroun" },
              { flag: "🇨🇮", name: "Côte d'Ivoire" },
              { flag: "🇸🇳", name: "Sénégal" },
              { flag: "🇳🇬", name: "Nigéria" },
              { flag: "🇫🇷", name: "France" },
              { flag: "🇺🇸", name: "États-Unis" },
              { flag: "🇨🇦", name: "Canada" },
            ].map((country) => (
              <span
                key={country.name}
                className="inline-flex items-center gap-1.5 bg-white border border-gray-200 text-gray-700 px-3 py-1.5 rounded-full text-xs font-medium shadow-sm hover:shadow-md hover:border-green-300 transition-all duration-150"
              >
                <span style={{ fontSize: "18px", lineHeight: 1 }}>{country.flag}</span>
                <span>{country.name}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
