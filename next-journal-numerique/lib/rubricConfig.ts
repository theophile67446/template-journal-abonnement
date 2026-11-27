/**
 * SYSTÈME DE CONFIGURATION DES RUBRIQUES
 * Définit l'identité visuelle, les composants spécialisés et les interactions
 * pour chaque rubrique du site Cameroon Tribune
 */

export interface RubricConfig {
  id: string;
  name: string;
  slug: string;
  description: string;
  
  // Palette de couleurs
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    textDark: string;
    textLight: string;
  };

  // Hero section
  hero: {
    style: 'institutional' | 'immersive' | 'dynamic' | 'data-driven' | 'visual' | 'timeline';
    backgroundPattern?: 'dots' | 'lines' | 'grid' | 'waves' | 'none';
    hasInteractiveElement: boolean;
    interactiveType?: 'map' | 'timeline' | 'stats' | 'carousel' | 'scores' | 'none';
  };

  // Typographie
  typography: {
    heroFontSize: 'sm' | 'md' | 'lg' | 'xl';
    heroFontWeight: 'normal' | 'bold' | 'black';
    heroStyle: 'serif' | 'sans-serif';
    subtitleStyle: 'elegant' | 'bold' | 'minimal';
  };

  // Iconographie
  icons: {
    primary: string;
    secondary: string[];
  };

  // Composants spécialisés
  specialComponents: {
    hasAgenda?: boolean;
    hasIndicators?: boolean;
    hasMap?: boolean;
    hasTimeline?: boolean;
    hasScores?: boolean;
    hasEvents?: boolean;
    hasGallery?: boolean;
    hasPoliticians?: boolean;
  };

  // Hiérarchie de contenu
  contentHierarchy: {
    priorityType: 'analysis' | 'breaking' | 'visual' | 'data' | 'speed' | 'depth';
    highlightStyle: 'bold' | 'subtle' | 'dramatic' | 'minimal';
    cardLayout: 'compact' | 'featured' | 'minimal' | 'visual-first';
  };

  // Animations
  animations: {
    heroAnimation: 'fade' | 'slide' | 'zoom' | 'parallax' | 'none';
    cardHoverEffect: 'lift' | 'glow' | 'scale' | 'slide' | 'minimal';
    transitionSpeed: 'fast' | 'normal' | 'slow';
  };

  // Métadonnées
  emoji?: string;
  tagline?: string;
}

export const RUBRIC_CONFIGS: Record<string, RubricConfig> = {
  politique: {
    id: 'politique',
    name: 'Politique',
    slug: 'politique',
    description: 'Actualités politiques, gouvernementales et décisions d\'État',
    colors: {
      primary: '#066833',
      secondary: '#0A8A43',
      accent: '#E8C21A',
      background: '#F0FFF4',
      textDark: '#1D2939',
      textLight: '#667085',
    },
    hero: {
      style: 'institutional',
      backgroundPattern: 'lines',
      hasInteractiveElement: true,
      interactiveType: 'timeline',
    },
    typography: {
      heroFontSize: 'xl',
      heroFontWeight: 'bold',
      heroStyle: 'serif',
      subtitleStyle: 'elegant',
    },
    icons: {
      primary: 'Building2',
      secondary: ['Users', 'Gavel', 'MapPin'],
    },
    specialComponents: {
      hasAgenda: true,
      hasPoliticians: true,
      hasTimeline: true,
    },
    contentHierarchy: {
      priorityType: 'depth',
      highlightStyle: 'bold',
      cardLayout: 'featured',
    },
    animations: {
      heroAnimation: 'parallax',
      cardHoverEffect: 'lift',
      transitionSpeed: 'normal',
    },
    emoji: '🏛️',
    tagline: 'Gouvernance & Décisions d\'État',
  },

  economie: {
    id: 'economie',
    name: 'Économie',
    slug: 'economie',
    description: 'Marchés, finance, développement économique',
    colors: {
      primary: '#0A8A43',
      secondary: '#1FA9E1',
      accent: '#F21F26',
      background: '#F0F9FF',
      textDark: '#1D2939',
      textLight: '#667085',
    },
    hero: {
      style: 'data-driven',
      backgroundPattern: 'grid',
      hasInteractiveElement: true,
      interactiveType: 'stats',
    },
    typography: {
      heroFontSize: 'lg',
      heroFontWeight: 'bold',
      heroStyle: 'sans-serif',
      subtitleStyle: 'minimal',
    },
    icons: {
      primary: 'TrendingUp',
      secondary: ['BarChart3', 'PieChart', 'DollarSign'],
    },
    specialComponents: {
      hasIndicators: true,
    },
    contentHierarchy: {
      priorityType: 'data',
      highlightStyle: 'dramatic',
      cardLayout: 'compact',
    },
    animations: {
      heroAnimation: 'zoom',
      cardHoverEffect: 'glow',
      transitionSpeed: 'fast',
    },
    emoji: '📊',
    tagline: 'Marchés & Indicateurs',
  },

  international: {
    id: 'international',
    name: 'International',
    slug: 'international',
    description: 'Actualités mondiales et géopolitique',
    colors: {
      primary: '#1FA9E1',
      secondary: '#0A8A43',
      accent: '#F21F26',
      background: '#F0F9FF',
      textDark: '#1D2939',
      textLight: '#667085',
    },
    hero: {
      style: 'immersive',
      backgroundPattern: 'waves',
      hasInteractiveElement: true,
      interactiveType: 'map',
    },
    typography: {
      heroFontSize: 'xl',
      heroFontWeight: 'bold',
      heroStyle: 'serif',
      subtitleStyle: 'elegant',
    },
    icons: {
      primary: 'Globe',
      secondary: ['MapPin', 'Plane', 'AlertCircle'],
    },
    specialComponents: {
      hasMap: true,
    },
    contentHierarchy: {
      priorityType: 'breaking',
      highlightStyle: 'dramatic',
      cardLayout: 'featured',
    },
    animations: {
      heroAnimation: 'parallax',
      cardHoverEffect: 'slide',
      transitionSpeed: 'normal',
    },
    emoji: '🌍',
    tagline: 'Géopolitique & Tensions Mondiales',
  },

  sports: {
    id: 'sports',
    name: 'Sports',
    slug: 'sports',
    description: 'Résultats, calendriers et actualités sportives',
    colors: {
      primary: '#F21F26',
      secondary: '#0A8A43',
      accent: '#E8C21A',
      background: '#FFF5F5',
      textDark: '#1D2939',
      textLight: '#667085',
    },
    hero: {
      style: 'dynamic',
      backgroundPattern: 'dots',
      hasInteractiveElement: true,
      interactiveType: 'scores',
    },
    typography: {
      heroFontSize: 'lg',
      heroFontWeight: 'black',
      heroStyle: 'sans-serif',
      subtitleStyle: 'bold',
    },
    icons: {
      primary: 'Trophy',
      secondary: ['Activity', 'Target', 'Zap'],
    },
    specialComponents: {
      hasScores: true,
    },
    contentHierarchy: {
      priorityType: 'speed',
      highlightStyle: 'dramatic',
      cardLayout: 'compact',
    },
    animations: {
      heroAnimation: 'slide',
      cardHoverEffect: 'scale',
      transitionSpeed: 'fast',
    },
    emoji: '⚽',
    tagline: 'Résultats & Calendriers',
  },

  culture: {
    id: 'culture',
    name: 'Culture',
    slug: 'culture',
    description: 'Arts, cinéma, musique et tendances culturelles',
    colors: {
      primary: '#E8C21A',
      secondary: '#F21F26',
      accent: '#1FA9E1',
      background: '#FFFBF0',
      textDark: '#1D2939',
      textLight: '#667085',
    },
    hero: {
      style: 'visual',
      backgroundPattern: 'none',
      hasInteractiveElement: true,
      interactiveType: 'carousel',
    },
    typography: {
      heroFontSize: 'lg',
      heroFontWeight: 'bold',
      heroStyle: 'serif',
      subtitleStyle: 'elegant',
    },
    icons: {
      primary: 'Palette',
      secondary: ['Music', 'Film', 'Sparkles'],
    },
    specialComponents: {
      hasGallery: true,
      hasEvents: true,
    },
    contentHierarchy: {
      priorityType: 'visual',
      highlightStyle: 'subtle',
      cardLayout: 'visual-first',
    },
    animations: {
      heroAnimation: 'fade',
      cardHoverEffect: 'lift',
      transitionSpeed: 'slow',
    },
    emoji: '🎨',
    tagline: 'Arts, Tendances & Inspiration',
  },

  societe: {
    id: 'societe',
    name: 'Société',
    slug: 'societe',
    description: 'Reportages sociaux, témoignages et impacts',
    colors: {
      primary: '#475467',
      secondary: '#0A8A43',
      accent: '#1FA9E1',
      background: '#F3F4F6',
      textDark: '#1D2939',
      textLight: '#667085',
    },
    hero: {
      style: 'immersive',
      backgroundPattern: 'none',
      hasInteractiveElement: false,
    },
    typography: {
      heroFontSize: 'lg',
      heroFontWeight: 'bold',
      heroStyle: 'serif',
      subtitleStyle: 'elegant',
    },
    icons: {
      primary: 'Users',
      secondary: ['Heart', 'Lightbulb', 'Share2'],
    },
    specialComponents: {},
    contentHierarchy: {
      priorityType: 'depth',
      highlightStyle: 'subtle',
      cardLayout: 'featured',
    },
    animations: {
      heroAnimation: 'fade',
      cardHoverEffect: 'lift',
      transitionSpeed: 'normal',
    },
    emoji: '👥',
    tagline: 'Reportages & Impacts Sociaux',
  },

  regions: {
    id: 'regions',
    name: 'Régions',
    slug: 'regions',
    description: 'Actualités régionales du Cameroun',
    colors: {
      primary: '#0A8A43',
      secondary: '#066833',
      accent: '#E8C21A',
      background: '#F0FFF4',
      textDark: '#1D2939',
      textLight: '#667085',
    },
    hero: {
      style: 'immersive',
      backgroundPattern: 'lines',
      hasInteractiveElement: true,
      interactiveType: 'map',
    },
    typography: {
      heroFontSize: 'lg',
      heroFontWeight: 'bold',
      heroStyle: 'serif',
      subtitleStyle: 'elegant',
    },
    icons: {
      primary: 'MapPin',
      secondary: ['Navigation', 'Compass', 'Map'],
    },
    specialComponents: {
      hasMap: true,
    },
    contentHierarchy: {
      priorityType: 'depth',
      highlightStyle: 'bold',
      cardLayout: 'featured',
    },
    animations: {
      heroAnimation: 'parallax',
      cardHoverEffect: 'lift',
      transitionSpeed: 'normal',
    },
    emoji: '🗺️',
    tagline: 'Actualités Régionales',
  },

  presidentiel: {
    id: 'presidentiel',
    name: 'Présidentiel',
    slug: 'presidentiel',
    description: 'Actualités présidentielles et décisions d\'État',
    colors: {
      primary: '#F21F26',
      secondary: '#066833',
      accent: '#E8C21A',
      background: '#FFF5F5',
      textDark: '#1D2939',
      textLight: '#667085',
    },
    hero: {
      style: 'institutional',
      backgroundPattern: 'lines',
      hasInteractiveElement: true,
      interactiveType: 'timeline',
    },
    typography: {
      heroFontSize: 'xl',
      heroFontWeight: 'black',
      heroStyle: 'serif',
      subtitleStyle: 'elegant',
    },
    icons: {
      primary: 'Crown',
      secondary: ['Gavel', 'Landmark', 'Flag'],
    },
    specialComponents: {
      hasTimeline: true,
    },
    contentHierarchy: {
      priorityType: 'depth',
      highlightStyle: 'dramatic',
      cardLayout: 'featured',
    },
    animations: {
      heroAnimation: 'parallax',
      cardHoverEffect: 'lift',
      transitionSpeed: 'normal',
    },
    emoji: '👑',
    tagline: 'Décisions Présidentielles',
  },
};

/**
 * Obtenir la configuration d'une rubrique
 */
export function getRubricConfig(slug: string): RubricConfig {
  return RUBRIC_CONFIGS[slug] || RUBRIC_CONFIGS.politique;
}

/**
 * Obtenir toutes les rubriques
 */
export function getAllRubrics(): RubricConfig[] {
  return Object.values(RUBRIC_CONFIGS);
}

/**
 * Mapper les slugs aux configurations
 */
export const RUBRIC_SLUG_MAP: Record<string, string> = {
  politique: 'politique',
  economie: 'economie',
  international: 'international',
  sports: 'sports',
  culture: 'culture',
  societe: 'societe',
  regions: 'regions',
  presidentiel: 'presidentiel',
};
