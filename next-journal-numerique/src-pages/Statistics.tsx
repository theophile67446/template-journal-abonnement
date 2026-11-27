"use client";

import Link from "next/link";
import { useState, useMemo } from "react";
import { ChevronRight, TrendingUp, Users, Eye, Share2, MessageSquare, Calendar, ArrowUp, ArrowDown } from "lucide-react";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from "recharts";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
/**
 * CHARTE GRAPHIQUE - PAGE STATISTIQUES
 * - Dashboard analytics avec KPIs
 * - Graphiques interactifs (Recharts)
 * - Engagement par jour/rubrique
 * - Articles populaires (top 20)
 * - Filtres temporels (7j, 30j, 90j, 1an)
 */

// Données simulées d'engagement
const generateEngagementData = (days: number) => {
  const data = [];
  for (let i = days; i > 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    data.push({
      date: date.toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' }),
      views: Math.floor(Math.random() * 15000) + 5000,
      uniqueReaders: Math.floor(Math.random() * 8000) + 2000,
      shares: Math.floor(Math.random() * 1200) + 200,
      comments: Math.floor(Math.random() * 800) + 100,
    });
  }
  return data;
};

// Données par rubrique
const rubricData = [
  { name: "Politique", value: 28, color: "#066833" },
  { name: "Économie", value: 22, color: "#0A8A43" },
  { name: "Société", value: 18, color: "#475467" },
  { name: "International", value: 15, color: "#1FA9E1" },
  { name: "Sports", value: 12, color: "#0A8A43" },
  { name: "Culture", value: 5, color: "#0A8A43" },
];

// Articles populaires
const topArticles = [
  { id: 1, title: "Cameroun - Vatican : Le pape Léon XIV arrive en avril pour une visite apostolique", rubric: "Présidentiel", views: 45230, shares: 3421, comments: 892, date: "26 Fév 2026", trend: "up" },
  { id: 2, title: "Préparatifs pour la MC14 : Le Cameroun prêt à accueillir les délégués de l'OMC", rubric: "Politique", views: 38912, shares: 2854, comments: 756, date: "24 Mar 2026", trend: "up" },
  { id: 3, title: "Assemblée nationale : Théodore Datouo élu président du bureau permanent", rubric: "Politique", views: 34567, shares: 2341, comments: 654, date: "18 Mar 2026", trend: "down" },
  { id: 4, title: "Économie : La Banque mondiale prévoit une croissance de 4,2% pour le Cameroun", rubric: "Économie", views: 31245, shares: 2156, comments: 543, date: "15 Mar 2026", trend: "up" },
  { id: 5, title: "Société : Les universités camerounaises renforcent leur classement africain", rubric: "Société", views: 28934, shares: 1987, comments: 512, date: "12 Mar 2026", trend: "up" },
  { id: 6, title: "International : La France renforce sa présence diplomatique en Afrique centrale", rubric: "International", views: 26543, shares: 1834, comments: 467, date: "10 Mar 2026", trend: "down" },
  { id: 7, title: "Sports : Le Cameroun se qualifie pour la Coupe d'Afrique des Nations", rubric: "Sports", views: 24876, shares: 1723, comments: 421, date: "08 Mar 2026", trend: "up" },
  { id: 8, title: "Culture : Festival Yaoundé célèbre la musique camerounaise", rubric: "Culture", views: 21345, shares: 1456, comments: 389, date: "05 Mar 2026", trend: "up" },
  { id: 9, title: "Régions : Douala accueille le sommet des villes côtières", rubric: "Régions", views: 19876, shares: 1289, comments: 334, date: "02 Mar 2026", trend: "down" },
  { id: 10, title: "Politique : Nouvelle loi sur la transparence gouvernementale adoptée", rubric: "Politique", views: 18543, shares: 1156, comments: 298, date: "28 Fév 2026", trend: "up" },
];

// Heatmap horaire (heures de la journée)
const hourlyData = [
  { hour: "00h", views: 1200 },
  { hour: "03h", views: 800 },
  { hour: "06h", views: 2100 },
  { hour: "09h", views: 8900 },
  { hour: "12h", views: 12300 },
  { hour: "15h", views: 9800 },
  { hour: "18h", views: 11200 },
  { hour: "21h", views: 6500 },
];

export default function Statistics() {
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [selectedRubric, setSelectedRubric] = useState<string | null>(null);

  // Générer les données en fonction de la plage temporelle
  const engagementData = useMemo(() => {
    const daysMap = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 };
    return generateEngagementData(daysMap[timeRange]);
  }, [timeRange]);

  // Calculer les KPIs
  const stats = useMemo(() => {
    const totalViews = engagementData.reduce((sum, d) => sum + d.views, 0);
    const totalReaders = engagementData.reduce((sum, d) => sum + d.uniqueReaders, 0);
    const totalShares = engagementData.reduce((sum, d) => sum + d.shares, 0);
    const totalComments = engagementData.reduce((sum, d) => sum + d.comments, 0);
    const avgReadTime = 4.2; // minutes
    const engagementRate = ((totalShares + totalComments) / totalViews * 100).toFixed(2);

    return {
      totalViews,
      totalReaders,
      totalShares,
      totalComments,
      avgReadTime,
      engagementRate,
    };
  }, [engagementData]);

  const filteredArticles = selectedRubric
    ? topArticles.filter(a => a.rubric === selectedRubric)
    : topArticles;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="border-b border-gray-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-3">
            <nav className="flex items-center gap-2 text-xs text-[#667085]">
              <Link href="/" className="hover:text-[#0A8A43] transition-colors">Accueil</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-[#1D2939] font-medium">Statistiques</span>
            </nav>
          </div>
        </div>

        {/* Hero Section */}
        <section className="bg-gradient-to-b from-[#F8F8F5] to-white border-b border-gray-200">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-12">
            <div className="flex items-center gap-3 mb-4">
              <TrendingUp className="w-6 h-6 text-[#0A8A43]" />
              <span className="text-[12px] font-bold text-[#667085] uppercase tracking-wider">Analytics</span>
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold text-[#1D2939] mb-3 font-serif">Statistiques & Engagement</h1>
            <p className="text-lg text-[#475467] max-w-2xl">Analysez les performances de vos articles, l'engagement des lecteurs et les tendances de consommation du contenu.</p>
          </div>
        </section>

        {/* Main Content */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-12">
          {/* Time Range Filter */}
          <div className="flex gap-2 mb-8">
            {(['7d', '30d', '90d', '1y'] as const).map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-4 py-2 rounded font-bold text-sm transition-colors ${
                  timeRange === range
                    ? 'bg-[#0A8A43] text-white'
                    : 'bg-gray-100 text-[#667085] hover:bg-gray-200'
                }`}
              >
                {range === '7d' ? '7 jours' : range === '30d' ? '30 jours' : range === '90d' ? '90 jours' : '1 an'}
              </button>
            ))}
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold text-[#667085] uppercase tracking-wider">Vues totales</span>
                <Eye className="w-5 h-5 text-[#0A8A43]" />
              </div>
              <p className="text-3xl font-bold text-[#1D2939]">{(stats.totalViews / 1000).toFixed(0)}K</p>
              <p className="text-xs text-[#667085] mt-2">+12% vs période précédente</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold text-[#667085] uppercase tracking-wider">Lecteurs uniques</span>
                <Users className="w-5 h-5 text-[#1FA9E1]" />
              </div>
              <p className="text-3xl font-bold text-[#1D2939]">{(stats.totalReaders / 1000).toFixed(1)}K</p>
              <p className="text-xs text-[#667085] mt-2">+8% vs période précédente</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold text-[#667085] uppercase tracking-wider">Partages</span>
                <Share2 className="w-5 h-5 text-[#F21F26]" />
              </div>
              <p className="text-3xl font-bold text-[#1D2939]">{(stats.totalShares / 1000).toFixed(1)}K</p>
              <p className="text-xs text-[#667085] mt-2">+15% vs période précédente</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold text-[#667085] uppercase tracking-wider">Taux d'engagement</span>
                <TrendingUp className="w-5 h-5 text-[#E8C21A]" />
              </div>
              <p className="text-3xl font-bold text-[#1D2939]">{stats.engagementRate}%</p>
              <p className="text-xs text-[#667085] mt-2">+3% vs période précédente</p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
            {/* Engagement Trend */}
            <div className="lg:col-span-2 bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#1D2939] mb-4">Tendance des vues</h2>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={engagementData}>
                  <defs>
                    <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0A8A43" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#0A8A43" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="date" stroke="#999999" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#999999" style={{ fontSize: '12px' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                    formatter={(value) => [`${(value as number).toLocaleString('fr-FR')} vues`, 'Vues']}
                  />
                  <Area type="monotone" dataKey="views" stroke="#0A8A43" fillOpacity={1} fill="url(#colorViews)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Distribution par rubrique */}
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#1D2939] mb-4">Distribution par rubrique</h2>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={rubricData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {rubricData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `${value}%`} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2">
                {rubricData.map((r) => (
                  <button
                    key={r.name}
                    onClick={() => setSelectedRubric(selectedRubric === r.name ? null : r.name)}
                    className={`w-full flex items-center justify-between p-2 rounded transition-colors ${
                      selectedRubric === r.name ? 'bg-[#F8F8F5]' : 'hover:bg-[#F8F8F5]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: r.color }} />
                      <span className="text-sm font-medium text-[#1D2939]">{r.name}</span>
                    </div>
                    <span className="text-sm font-bold text-[#667085]">{r.value}%</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Engagement Metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
            {/* Partages & Commentaires */}
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#1D2939] mb-4">Partages & Commentaires</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={engagementData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="date" stroke="#999999" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#999999" style={{ fontSize: '12px' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px' }} />
                  <Legend />
                  <Bar dataKey="shares" fill="#F21F26" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="comments" fill="#1FA9E1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Engagement par heure */}
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#1D2939] mb-4">Engagement par heure</h2>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={hourlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="hour" stroke="#999999" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#999999" style={{ fontSize: '12px' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #E5E7EB', borderRadius: '8px' }} />
                  <Line type="monotone" dataKey="views" stroke="#0A8A43" strokeWidth={2} dot={{ fill: '#0A8A43', r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Articles */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#1D2939] mb-6">Articles les plus populaires</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-bold text-[#667085] uppercase tracking-wider text-[11px]">Article</th>
                    <th className="text-center py-3 px-4 font-bold text-[#667085] uppercase tracking-wider text-[11px]">Vues</th>
                    <th className="text-center py-3 px-4 font-bold text-[#667085] uppercase tracking-wider text-[11px]">Partages</th>
                    <th className="text-center py-3 px-4 font-bold text-[#667085] uppercase tracking-wider text-[11px]">Commentaires</th>
                    <th className="text-center py-3 px-4 font-bold text-[#667085] uppercase tracking-wider text-[11px]">Tendance</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredArticles.map((article, i) => (
                    <tr key={article.id} className={`border-b border-gray-100 hover:bg-[#F8F8F5] transition-colors ${i === filteredArticles.length - 1 ? 'border-0' : ''}`}>
                      <td className="py-4 px-4">
                        <div>
                          <p className="font-bold text-[#1D2939] line-clamp-2">{article.title}</p>
                          <p className="text-xs text-[#667085] mt-1">{article.rubric} • {article.date}</p>
                        </div>
                      </td>
                      <td className="text-center py-4 px-4">
                        <p className="font-bold text-[#1D2939]">{(article.views / 1000).toFixed(1)}K</p>
                      </td>
                      <td className="text-center py-4 px-4">
                        <p className="font-bold text-[#1D2939]">{(article.shares / 1000).toFixed(1)}K</p>
                      </td>
                      <td className="text-center py-4 px-4">
                        <p className="font-bold text-[#1D2939]">{article.comments}</p>
                      </td>
                      <td className="text-center py-4 px-4">
                        <div className="flex items-center justify-center gap-1">
                          {article.trend === 'up' ? (
                            <>
                              <ArrowUp className="w-4 h-4 text-green-600" />
                              <span className="text-xs font-bold text-green-600">+12%</span>
                            </>
                          ) : (
                            <>
                              <ArrowDown className="w-4 h-4 text-red-600" />
                              <span className="text-xs font-bold text-red-600">-5%</span>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {selectedRubric && filteredArticles.length === 0 && (
              <div className="text-center py-8">
                <p className="text-[#667085]">Aucun article pour la rubrique {selectedRubric}</p>
              </div>
            )}
          </div>

          {/* Info Box */}
          <div className="mt-8 p-6 bg-[#F8F8F5] rounded-lg border border-gray-200">
            <p className="text-sm text-[#475467]">
              <span className="font-bold">💡 Conseil :</span> Les articles publiés le matin entre 9h et 12h génèrent 35% plus d'engagement. Optimisez votre calendrier éditorial en fonction de ces données.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
