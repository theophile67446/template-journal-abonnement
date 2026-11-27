import { User } from 'lucide-react';
import React from 'react';

interface PersonalityAvatarProps {
  name?: string;
  title?: string;
  category?: 'politique' | 'economie' | 'societe' | 'international' | 'sports' | 'culture';
  imageUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showLabel?: boolean;
  className?: string;
  enableRealImages?: boolean; // Fallback pour les vraies photos
}

/**
 * Palette de dégradés par catégorie
 * Chaque catégorie a sa propre identité visuelle
 */
const GRADIENT_PALETTE: Record<string, { from: string; to: string; icon: string }> = {
  politique: {
    from: '#066833',
    to: '#0A8A43',
    icon: '🏛️',
  },
  gouvernement: {
    from: '#066833',
    to: '#0A8A43',
    icon: '🏛️',
  },
  presidentiel: {
    from: '#066833',
    to: '#0A8A43',
    icon: '🏛️',
  },
  economie: {
    from: '#1FA9E1',
    to: '#0A8A43',
    icon: '📈',
  },
  entreprises: {
    from: '#1FA9E1',
    to: '#0A8A43',
    icon: '📈',
  },
  societe: {
    from: '#475467',
    to: '#667085',
    icon: '👥',
  },
  education: {
    from: '#475467',
    to: '#667085',
    icon: '🎓',
  },
  international: {
    from: '#1FA9E1',
    to: '#066833',
    icon: '🌍',
  },
  sports: {
    from: '#E8C21A',
    to: '#D4A500',
    icon: '⚽',
  },
  culture: {
    from: '#C41E3A',
    to: '#8B0000',
    icon: '🎨',
  },
};

const DEFAULT_GRADIENT = { from: '#667085', to: '#475467', icon: '👤' };

/**
 * Génère un dégradé basé sur le hash du nom
 */
function getGradientFromName(name?: string): { from: string; to: string } {
  if (!name) {
    return { from: '#667085', to: '#475467' };
  }

  const hash = name
    .split('')
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const colors = Object.values(GRADIENT_PALETTE);
  const selected = colors[hash % colors.length];

  return { from: selected.from, to: selected.to };
}

/**
 * Extrait les initiales du nom
 */
function getInitials(name?: string): string {
  if (!name) return '?';
  // Enlever les préfixes communs s'ils existent
  const cleanName = name.replace(/^(M\.|Mme|Dr|Pr|Chevalier|Chef|S\.E\.)\s+/, '');
  const parts = cleanName.split(' ').filter(p => p.length > 0);
  
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Détermine la taille en pixels
 */
function getSizeInPixels(size: string): number {
  const sizes: Record<string, number> = {
    sm: 64,
    md: 96,
    lg: 160,
    xl: 240,
  };
  return sizes[size] || 96;
}

/**
 * Détermine la taille de la police pour les initiales
 */
function getFontSize(size: string): string {
  const sizes: Record<string, string> = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-4xl',
    xl: 'text-6xl',
  };
  return sizes[size] || 'text-2xl';
}

export default function PersonalityAvatar({
  name,
  title,
  category = 'politique',
  imageUrl,
  size = 'md',
  showLabel = false,
  className = '',
  enableRealImages = false,
}: PersonalityAvatarProps) {
  const sizePixels = getSizeInPixels(size);
  const fontSize = getFontSize(size);
  const initials = getInitials(name);

  // Déterminer le dégradé (avec fallback sécurisé)
  const categoryGradient = (category && GRADIENT_PALETTE[category]) || DEFAULT_GRADIENT;

  // Vérifier si on doit afficher l'image réelle
  const shouldShowImage = enableRealImages && imageUrl;

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {/* Avatar Container */}
      <div
        className="relative flex-shrink-0 rounded-full overflow-hidden border-4 border-white shadow-lg transition-transform hover:scale-105"
        style={{
          width: `${sizePixels}px`,
          height: `${sizePixels}px`,
          borderColor: 'rgba(255, 255, 255, 0.8)',
        }}
      >
        {/* Placeholder avec dégradé et initiales (toujours affiché comme fallback) */}
        <div
          className="w-full h-full flex items-center justify-center relative"
          style={{
            background: `linear-gradient(135deg, ${categoryGradient.from}, ${categoryGradient.to})`,
          }}
        >
          {/* Noise/Grain Texture Overlay for premium look */}
          <div 
            className="absolute inset-0 opacity-[0.15] mix-blend-overlay pointer-events-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
            }}
          />

          {/* Motif de fond subtil (Cercles concentriques) */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `radial-gradient(circle at center, rgba(255,255,255,0.4) 0%, transparent 70%)`,
            }}
          />

          {/* Contenu du placeholder */}
          <div className="relative z-10 flex flex-col items-center justify-center text-white">
            {/* Initiales avec police Merriweather pour le look institutionnel */}
            <div 
              className={`${fontSize} font-black tracking-tight leading-none drop-shadow-md`}
              style={{ fontFamily: "'Merriweather', serif" }}
            >
              {initials}
            </div>
            
            {/* Sous-rubrique textuelle discrète au lieu d'emoji */}
            {category && size !== 'sm' && (
              <div className="text-[8px] mt-1.5 opacity-60 font-bold uppercase tracking-[0.2em]">
                {category}
              </div>
            )}
          </div>

          {/* Image réelle par-dessus si activée */}
          {enableRealImages && imageUrl && (
            <div className="absolute inset-0 z-20">
              <img
                src={imageUrl}
                alt={name}
                className="w-full h-full object-cover transition-opacity duration-300"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.opacity = '0';
                }}
              />
              {/* Overlay subtil sur l'image pour l'unifier au design */}
              <div className="absolute inset-0 bg-black/5 mix-blend-multiply" />
            </div>
          )}

          {/* Indicateur "placeholder" subtil (uniquement si pas d'image) */}
          {!shouldShowImage && (
            <div className="absolute bottom-1 right-1 w-2 h-2 bg-white/40 rounded-full" />
          )}
        </div>
      </div>

      {/* Label optionnel */}
      {showLabel && (
        <div className="text-center">
          {name && (
            <p className="font-bold text-[#1D2939] text-sm leading-tight">
              {name}
            </p>
          )}
          {title && (
            <p className="text-xs text-[#667085] leading-tight">{title}</p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Variante compacte pour les grilles
 */
export function PersonalityAvatarCompact({
  name,
  category = 'politique',
  imageUrl,
  enableRealImages = false,
}: Omit<PersonalityAvatarProps, 'size' | 'showLabel'>) {
  return (
    <PersonalityAvatar
      name={name}
      category={category}
      imageUrl={imageUrl}
      size="md"
      showLabel={false}
      enableRealImages={enableRealImages}
    />
  );
}

/**
 * Variante pour les détails
 */
export function PersonalityAvatarLarge({
  name,
  title,
  category = 'politique',
  imageUrl,
  enableRealImages = false,
}: Omit<PersonalityAvatarProps, 'size' | 'showLabel'>) {
  return (
    <PersonalityAvatar
      name={name}
      title={title}
      category={category}
      imageUrl={imageUrl}
      size="xl"
      showLabel={true}
      enableRealImages={enableRealImages}
    />
  );
}
