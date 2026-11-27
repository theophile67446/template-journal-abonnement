"use client";

import { RubricConfig } from '@/lib/rubricConfig';
import { ChevronRight, TrendingUp, BarChart3, Globe, Trophy, Palette, Users, MapPin, Crown } from 'lucide-react';

interface RubricHeroProps {
  config: RubricConfig;
  title: string;
  subtitle: string;
  articleCount?: number;
}

const IconMap: Record<string, React.ReactNode> = {
  Building2: '🏛️',
  TrendingUp: '📈',
  Globe: '🌍',
  Trophy: '⚽',
  Palette: '🎨',
  Users: '👥',
  MapPin: '🗺️',
  Crown: '👑',
};

export default function RubricHero({
  config,
  title,
  subtitle,
  articleCount = 0,
}: RubricHeroProps) {
  // Déterminer les classes d'animation basées sur le style
  const getHeroAnimationClass = () => {
    switch (config.animations.heroAnimation) {
      case 'parallax':
        return 'animate-parallax';
      case 'slide':
        return 'animate-slide-in-up';
      case 'zoom':
        return 'animate-zoom-in';
      case 'fade':
        return 'animate-fade-in';
      default:
        return '';
    }
  };

  // Déterminer le pattern de fond
  const getBackgroundPattern = () => {
    switch (config.hero.backgroundPattern) {
      case 'dots':
        return 'bg-[radial-gradient(circle,_rgba(0,0,0,0.05)_1px,_transparent_1px)] bg-[length:20px_20px]';
      case 'lines':
        return 'bg-[linear-gradient(90deg,_rgba(0,0,0,0.02)_1px,_transparent_1px)] bg-[length:20px_1px]';
      case 'grid':
        return 'bg-[linear-gradient(0deg,rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[length:20px_20px]';
      case 'waves':
        return 'bg-gradient-to-br from-transparent via-transparent to-transparent';
      default:
        return '';
    }
  };

  // Déterminer la taille de la typographie
  const getHeroFontSize = () => {
    switch (config.typography.heroFontSize) {
      case 'sm':
        return 'text-3xl sm:text-4xl';
      case 'md':
        return 'text-4xl sm:text-5xl';
      case 'lg':
        return 'text-4xl sm:text-5xl lg:text-6xl';
      case 'xl':
        return 'text-5xl sm:text-6xl lg:text-7xl';
      default:
        return 'text-4xl sm:text-5xl';
    }
  };

  // Déterminer le poids de la typographie
  const getHeroFontWeight = () => {
    switch (config.typography.heroFontWeight) {
      case 'normal':
        return 'font-normal';
      case 'bold':
        return 'font-bold';
      case 'black':
        return 'font-black';
      default:
        return 'font-bold';
    }
  };

  // Déterminer la famille de typographie
  const getHeroFontFamily = () => {
    return config.typography.heroStyle === 'serif' ? 'font-serif' : 'font-sans';
  };

  return (
    <section
      className={`relative overflow-hidden py-16 lg:py-24 ${getBackgroundPattern()}`}
      style={{
        backgroundColor: config.colors.background,
        borderBottom: `3px solid ${config.colors.primary}`,
      }}
    >
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {config.hero.backgroundPattern === 'waves' && (
          <svg
            className="absolute bottom-0 left-0 w-full h-32 opacity-10"
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
          >
            <path
              d="M0,50 Q300,0 600,50 T1200,50 L1200,120 L0,120 Z"
              fill={config.colors.primary}
            />
          </svg>
        )}
      </div>

      {/* Content */}
      <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-8">
          <span className="text-sm font-bold uppercase tracking-wider" style={{ color: config.colors.primary }}>
            {config.emoji} {config.name}
          </span>
          <ChevronRight className="w-4 h-4" style={{ color: config.colors.textLight }} />
          <span className="text-sm" style={{ color: config.colors.textLight }}>
            {articleCount} article{articleCount > 1 ? 's' : ''}
          </span>
        </div>

        {/* Main Title */}
        <div className={`mb-6 ${getHeroAnimationClass()}`}>
          <h1
            className={`${getHeroFontSize()} ${getHeroFontWeight()} ${getHeroFontFamily()} leading-[1.1] mb-4`}
            style={{ color: config.colors.textDark }}
          >
            {title}
          </h1>
        </div>

        {/* Subtitle */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <p
              className="text-lg leading-relaxed"
              style={{ color: config.colors.textLight }}
            >
              {subtitle}
            </p>
            <p
              className="text-sm mt-4 italic"
              style={{ color: config.colors.accent }}
            >
              {config.tagline}
            </p>
          </div>

          {/* Interactive Element Preview */}
          {config.hero.hasInteractiveElement && (
            <div
              className="rounded-lg p-6 border-2 flex items-center justify-center min-h-[200px]"
              style={{
                backgroundColor: `${config.colors.primary}15`,
                borderColor: config.colors.primary,
              }}
            >
              <div className="text-center">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
                  style={{ backgroundColor: config.colors.primary }}
                >
                  <span className="text-white text-lg">
                    {config.hero.interactiveType === 'map' && '🗺️'}
                    {config.hero.interactiveType === 'timeline' && '📅'}
                    {config.hero.interactiveType === 'stats' && '📊'}
                    {config.hero.interactiveType === 'carousel' && '🎠'}
                    {config.hero.interactiveType === 'scores' && '⚽'}
                  </span>
                </div>
                <p className="text-sm font-bold" style={{ color: config.colors.primary }}>
                  {config.hero.interactiveType === 'map' && 'Carte interactive'}
                  {config.hero.interactiveType === 'timeline' && 'Timeline gouvernementale'}
                  {config.hero.interactiveType === 'stats' && 'Indicateurs en temps réel'}
                  {config.hero.interactiveType === 'carousel' && 'Galerie de tendances'}
                  {config.hero.interactiveType === 'scores' && 'Scores live'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* CTA */}
        <div className="mt-10 flex flex-wrap gap-4">
          <button
            className="inline-flex items-center gap-2 px-6 py-3 font-bold rounded transition-all"
            style={{
              backgroundColor: config.colors.primary,
              color: 'white',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.opacity = '0.9';
              (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.opacity = '1';
              (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
            }}
          >
            <TrendingUp className="w-4 h-4" />
            Lire les derniers articles
          </button>

          <button
            className="inline-flex items-center gap-2 px-6 py-3 font-bold rounded border-2 transition-all"
            style={{
              borderColor: config.colors.primary,
              color: config.colors.primary,
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = `${config.colors.primary}10`;
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
            }}
          >
            S'abonner aux alertes
          </button>
        </div>
      </div>
    </section>
  );
}
