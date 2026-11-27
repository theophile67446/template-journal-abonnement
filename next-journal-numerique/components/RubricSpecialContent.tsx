"use client";

import { RubricConfig } from '@/lib/rubricConfig';
import { Calendar, TrendingUp, MapPin, Trophy, Music, Clock } from 'lucide-react';

interface RubricSpecialContentProps {
  config: RubricConfig;
}

/**
 * Agenda gouvernemental pour la rubrique Politique
 */
function PoliticalAgenda({ config }: { config: RubricConfig }) {
  const agendaItems = [
    { date: '27 Mar', event: 'Conseil des ministres', location: 'Palais de l\'Unité' },
    { date: '28 Mar', event: 'Visite du PM en région', location: 'Douala' },
    { date: '30 Mar', event: 'Débat parlementaire', location: 'Assemblée nationale' },
  ];

  return (
    <div className="bg-white rounded-lg border-2 p-6" style={{ borderColor: config.colors.primary }}>
      <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: config.colors.primary }}>
        <Calendar className="w-5 h-5" />
        Agenda gouvernemental
      </h3>
      <div className="space-y-3">
        {agendaItems.map((item, i) => (
          <div key={i} className="flex gap-4 pb-3 border-b border-gray-100 last:border-0">
            <div
              className="px-3 py-1 rounded font-bold text-sm text-white"
              style={{ backgroundColor: config.colors.primary }}
            >
              {item.date}
            </div>
            <div className="flex-1">
              <p className="font-bold text-[#1D2939]">{item.event}</p>
              <p className="text-sm text-[#667085] flex items-center gap-1 mt-1">
                <MapPin className="w-3 h-3" /> {item.location}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Indicateurs économiques
 */
function EconomicIndicators({ config }: { config: RubricConfig }) {
  const indicators = [
    { name: 'Croissance PIB', value: '4.2%', change: '+0.3%', trend: 'up' },
    { name: 'Inflation', value: '3.8%', change: '-0.2%', trend: 'down' },
    { name: 'Taux de change', value: '655 FCFA/€', change: '+2.1%', trend: 'up' },
    { name: 'Réserves de change', value: '$4.2B', change: '+$150M', trend: 'up' },
  ];

  return (
    <div className="bg-white rounded-lg border-2 p-6" style={{ borderColor: config.colors.primary }}>
      <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: config.colors.primary }}>
        <TrendingUp className="w-5 h-5" />
        Indicateurs clés
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {indicators.map((ind, i) => (
          <div key={i} className="p-4 rounded bg-[#F8F8F5]">
            <p className="text-sm text-[#667085] mb-1">{ind.name}</p>
            <p className="text-2xl font-bold text-[#1D2939]">{ind.value}</p>
            <p className={`text-sm font-bold mt-1 ${ind.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
              {ind.change}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Focus pays pour International
 */
function CountryFocus({ config }: { config: RubricConfig }) {
  const countries = [
    { name: 'France', status: 'Tensions diplomatiques', icon: '🇫🇷' },
    { name: 'Nigéria', status: 'Stabilité régionale', icon: '🇳🇬' },
    { name: 'États-Unis', status: 'Relations bilatérales', icon: '🇺🇸' },
  ];

  return (
    <div className="bg-white rounded-lg border-2 p-6" style={{ borderColor: config.colors.primary }}>
      <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: config.colors.primary }}>
        <MapPin className="w-5 h-5" />
        Focus géopolitique
      </h3>
      <div className="space-y-3">
        {countries.map((country, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded hover:bg-[#F8F8F5] transition-colors cursor-pointer">
            <span className="text-2xl">{country.icon}</span>
            <div className="flex-1">
              <p className="font-bold text-[#1D2939]">{country.name}</p>
              <p className="text-sm text-[#667085]">{country.status}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Scores live pour Sports
 */
function LiveScores({ config }: { config: RubricConfig }) {
  const scores = [
    { team1: 'Lions Indomptables', score1: 2, team2: 'Côte d\'Ivoire', score2: 1, status: 'Terminé' },
    { team1: 'Coton Sport', score1: 1, team2: 'Canon Yaoundé', score2: 1, status: 'En direct' },
    { team1: 'Astres FC', score1: 0, team2: 'Dynamo Douala', score2: 0, status: 'À venir' },
  ];

  return (
    <div className="bg-white rounded-lg border-2 p-6" style={{ borderColor: config.colors.primary }}>
      <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: config.colors.primary }}>
        <Trophy className="w-5 h-5" />
        Scores live
      </h3>
      <div className="space-y-3">
        {scores.map((match, i) => (
          <div key={i} className="p-4 rounded bg-[#F8F8F5] border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold px-2 py-1 rounded" style={{ backgroundColor: `${config.colors.primary}20`, color: config.colors.primary }}>
                {match.status}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-bold text-[#1D2939]">{match.team1}</p>
              </div>
              <div className="text-center px-4">
                <p className="text-2xl font-black" style={{ color: config.colors.primary }}>
                  {match.score1} - {match.score2}
                </p>
              </div>
              <div className="flex-1 text-right">
                <p className="text-sm font-bold text-[#1D2939]">{match.team2}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Événements culturels
 */
function CulturalEvents({ config }: { config: RubricConfig }) {
  const events = [
    { name: 'Festival Yaoundé', date: '5-7 Avril', type: 'Musique' },
    { name: 'Exposition d\'art moderne', date: 'Jusqu\'au 30 Avril', type: 'Arts' },
    { name: 'Cinéma en plein air', date: 'Tous les vendredis', type: 'Cinéma' },
  ];

  return (
    <div className="bg-white rounded-lg border-2 p-6" style={{ borderColor: config.colors.primary }}>
      <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: config.colors.primary }}>
        <Music className="w-5 h-5" />
        Événements & Sorties
      </h3>
      <div className="space-y-3">
        {events.map((event, i) => (
          <div key={i} className="p-3 rounded hover:bg-[#F8F8F5] transition-colors cursor-pointer border-l-4" style={{ borderColor: config.colors.primary }}>
            <p className="font-bold text-[#1D2939]">{event.name}</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-[#667085] flex items-center gap-1">
                <Clock className="w-3 h-3" /> {event.date}
              </span>
              <span className="text-xs font-bold px-2 py-1 rounded" style={{ backgroundColor: `${config.colors.primary}20`, color: config.colors.primary }}>
                {event.type}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Composant principal qui affiche le contenu spécialisé approprié
 */
export default function RubricSpecialContent({ config }: RubricSpecialContentProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 my-12">
      {config.specialComponents.hasAgenda && <PoliticalAgenda config={config} />}
      {config.specialComponents.hasIndicators && <EconomicIndicators config={config} />}
      {config.specialComponents.hasMap && <CountryFocus config={config} />}
      {config.specialComponents.hasScores && <LiveScores config={config} />}
      {config.specialComponents.hasEvents && <CulturalEvents config={config} />}

      {/* Placeholder si aucun composant spécialisé */}
      {!Object.values(config.specialComponents).some(v => v) && (
        <div className="lg:col-span-2 p-8 bg-[#F8F8F5] rounded-lg border border-gray-200 text-center">
          <p className="text-[#667085]">Contenu spécialisé à venir pour cette rubrique</p>
        </div>
      )}
    </div>
  );
}
