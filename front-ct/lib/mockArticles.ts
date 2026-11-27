
export interface ArticleData {
  id: string;
  slug: string;
  rubric: string;
  rubricSlug?: string;
  rubricColor: string;
  isPremium: boolean;
  isSponsored: boolean;
  sponsoredBadgeActive?: boolean;
  sponsoredCampaignId?: string;
  sponsoredCampaignStatus?: string;
  featuredUntil?: string | null;
  outboundLinks?: Array<{ url: string; label?: string; trackId?: string }>;
  isFeatured?: boolean;
  isHighlight?: boolean;
  isBreaking?: boolean;
  isArchived?: boolean;
  publishedAt?: string | null;
  title: string;
  subtitle: string;
  subRubric?: string;
  region?: string;
  author: {
    name: string;
    bio: string;
    avatar: string;
  };
  date: string;
  readTime: string;
  views: string;
  imageCaption: string;
  image: string;
  content: string[];
  bodyHtml?: string;
  tags: string[];
}

export const MOCK_ARTICLES: Record<string, ArticleData> = {
  "premium-vatican": {
    id: "article-pope-vatican",
    slug: "premium-vatican",
    rubric: "POLITIQUE",
    rubricColor: "#066833",
    isPremium: true,
    isSponsored: false,
    title: "Cameroun - Vatican : Le pape Léon XIV arrive en avril pour une visite apostolique historique",
    subtitle: "Une visite qui marquera un tournant dans les relations diplomatiques entre le Cameroun et le Saint-Siège, avec des étapes à Yaoundé, Bamenda et Douala.",
    author: { name: "Jean Francis", bio: "Correspondant diplomatique", avatar: "JF" },
    date: "26 Février 2026",
    readTime: "8 min de lecture",
    views: "12 450",
    imageCaption: "Le palais de l'Unité à Yaoundé (Archives CT)",
    image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp",
    content: [
      "Plus de doute désormais. Le pape Léon XIV sera l'hôte du Cameroun du 15 au 18 avril 2026, dans le cadre d'une visite apostolique qui va le conduire dans les villes de Yaoundé, Bamenda et Douala. Cette annonce officielle, attendue depuis plusieurs mois, marque un événement diplomatique majeur pour la nation camerounaise.",
      "La visite papale s'inscrit dans une stratégie de rapprochement entre le Saint-Siège et les nations africaines. Elle intervient à un moment crucial où le Cameroun renforce sa présence sur la scène internationale et consolide ses relations avec les puissances mondiales. Le choix du Cameroun comme destination n'est pas anodin : il témoigne de la reconnaissance du rôle stabilisateur du pays en Afrique centrale.",
      "Selon les sources du Palais de l'Unité, les préparatifs sont déjà en cours. Une délégation vaticane doit arriver à Yaoundé dans les prochaines semaines pour finaliser les modalités de la visite. Le protocole prévoit des rencontres officielles avec le Chef de l'État, des cérémonies religieuses et des visites pastorales dans les trois villes.",
      "Cette visite revêt une importance particulière pour la communauté catholique camerounaise, qui représente environ 40% de la population. Les diocèses de Yaoundé, Bamenda et Douala se préparent à accueillir dignement le Souverain Pontife. Des travaux de rénovation sont en cours dans plusieurs cathédrales et lieux de culte.",
      "Les historiens rappellent que le Cameroun a déjà reçu deux papes : Jean-Paul II en 1988 et 1995, et Benoît XVI en 2009. Ces visites avaient marqué les esprits et renforcé les liens entre le pays et l'Église catholique. La venue du pape Léon XIV s'inscrit dans cette continuité historique tout en ouvrant de nouvelles perspectives.",
      "Au-delà de l'aspect religieux, cette visite aura des implications géopolitiques significatives. Elle témoigne de la reconnaissance internationale du Cameroun comme acteur clé en Afrique centrale et de son rôle de stabilisateur régional. Les observateurs s'attendent à ce que cette visite donne un nouvel élan aux relations bilatérale entre le Cameroun et le Vatican.",
      "Le programme officiel, encore en cours de finalisation, prévoit une messe pontificale au stade Ahmadou Ahidjo de Yaoundé, une visite à la cathédrale Notre-Dame-des-Victoires de Yaoundé, une étape à Bamenda pour rencontrer les communautés chrétiennes du Nord-Ouest, et une dernière journée à Douala, capitale économique du pays.",
      "Les autorités camerounaises ont d'ores et déjà annoncé un plan de sécurité renforcé pour l'occasion. Les forces de l'ordre, en collaboration avec les services de sécurité du Vatican, travaillent à la mise en place d'un dispositif qui garantira la sécurité du Souverain Pontife tout en permettant aux fidèles de participer aux différents événements.",
    ],
    tags: ["Vatican", "Diplomatie", "Cameroun", "Visite papale", "Politique", "Afrique centrale"]
  },
  "free-economy": {
    id: "article-eco-growth",
    slug: "free-economy",
    rubric: "ÉCONOMIE",
    rubricColor: "#0A8A43",
    isPremium: false,
    isSponsored: false,
    title: "Croissance économique : Le FMI revoit à la hausse les prévisions du Cameroun",
    subtitle: "Le Fonds Monétaire International table sur une croissance de 4,2% en 2026, portée par la diversification de l'économie hors-pétrole.",
    author: { name: "Eulalia Amabo", bio: "Chef du desk Économie", avatar: "EA" },
    date: "25 Mars 2026",
    readTime: "5 min de lecture",
    views: "8 920",
    imageCaption: "Activité commerciale intense au Port Autonome de Douala (Photo archives)",
    image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-societe-YcFm6ghBBRafnyG5YPqUmX.webp",
    content: [
      "Les indicateurs économiques du Cameroun passent au vert selon le dernier rapport Perspectives Économiques Régionales du FMI. L'institution de Bretton Woods a revu à la hausse ses prévisions de croissance pour le pays, la portant de 3,9% à 4,2% pour l'exercice 2026.",
      "Cette performance est principalement attribuée à la résilience du secteur non-pétrolier, notamment l'agriculture de transformation et les services. Les réformes structurelles engagées par le gouvernement dans le cadre de la SND30 (Stratégie Nationale de Développement) commencent à porter leurs fruits, créant un environnement plus propice à l'investissement privé.",
      "L'inflation, bien que toujours sous pression en raison des tensions mondiales, devrait se stabiliser autour de 3%, respectant ainsi les critères de convergence de la zone CEMAC. Le FMI souligne toutefois que des défis subsistent, notamment la nécessité de poursuivre l'assainissement budgétaire et d'améliorer la collecte des recettes non-pétrolières.",
      "Le port autonome de Douala et celui d'Kribi enregistrent des hausses de trafic records, témoignant du dynamisme du commerce extérieur. Les exportations de cacao et de bois transformé ont connu une augmentation significative au premier semestre 2026, compensant en partie la volatilité des cours mondiaux du pétrole.",
      "Pour les experts, cette révision à la hausse est un signal positif pour les investisseurs internationaux. Elle confirme la position du Cameroun comme moteur économique de la sous-région Afrique centrale. Cependant, le FMI appelle à une vigilance accrue concernant la dette publique, tout en saluant les efforts de transparence dans la gestion des finances de l'État.",
      "Les perspectives pour 2027 s'annoncent également encourageantes, avec la mise en service attendue de plusieurs grands projets d'infrastructure énergétique qui devraient réduire les coûts de production pour l'industrie locale.",
    ],
    tags: ["FMI", "Économie", "Cameroun", "Croissance", "Investissement", "SND30"]
  },
  "preparations-mc14": {
    id: "article-mc14-preps",
    slug: "preparations-mc14",
    rubric: "POLITIQUE",
    rubricColor: "#066833",
    isPremium: false,
    isSponsored: false,
    title: "Preparations For MC14: Cameroon Set To Host Delegates",
    subtitle: "The country finalizes the last adjustments for the 14th Ministerial Conference of the WTO in Yaoundé.",
    author: { name: "Eulalia AMABO", bio: "Senior Reporter", avatar: "EA" },
    date: "24 Mars 2026",
    readTime: "6 min de lecture",
    views: "5 670",
    imageCaption: "The Prime Minister presiding over the inter-ministerial committee meeting.",
    image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp",
    content: [
      "As Cameroon makes last minute adjustments with regards to hosting the 14th Ministerial Conference of the World Trade Organisation (WTO), the Prime Minister, Head of Government, Joseph Dion Ngute, presided over a crucial meeting yesterday.",
      "The meeting aimed at reviewing the level of preparedness across various sub-committees. Reports from security, logistics, and communication sectors indicate that Yaoundé is more than ready to welcome over 2,000 delegates from across the globe.",
      "This conference is expected to discuss major global trade issues, with a focus on digital commerce and food security. For Cameroon, hosting this event is a significant diplomatic and economic opportunity to showcase its emerging market potential.",
      "Hotels and transport services in the capital have been put on high alert to ensure a hitch-free stay for international visitors. The government has also launched a beautification campaign in the city to reflect the hospitality of the Cameroonian people.",
      "International observers see this as a test of Cameroon's ability to host top-tier global events. The success of MC14 could pave the way for more international summits in the Central African sub-region.",
    ],
    tags: ["MC14", "WTO", "Trade", "Diplomacy", "Cameroon", "Joseph Dion Ngute"]
  },
  "prorogation-mandat": {
    id: "article-mandat-prorogation",
    slug: "prorogation-mandat",
    rubric: "POLITIQUE",
    rubricColor: "#066833",
    isPremium: true,
    isSponsored: false,
    title: "Prorogation de mandat: Le projet de loi expliqué aux députés",
    subtitle: "Le gouvernement défend la nécessité d'une prolongation exceptionnelle des mandats électifs pour harmoniser le calendrier électoral.",
    author: { name: "Lucien BODO", bio: "Chroniqueur politique", avatar: "LB" },
    date: "24 Mars 2026",
    readTime: "7 min de lecture",
    views: "9 120",
    imageCaption: "Session plénière à l'Assemblée Nationale (Archives)",
    image: "https://images.unsplash.com/photo-1590073844006-33379778ae09?auto=format&fit=crop&q=80&w=1200",
    content: [
      "Le ministre délégué à la présidence chargé des Relations avec les Assemblées, François Bolvine Wakata, a défendu le texte hier devant la Commission des Lois constitutionnelles de l’Assemblée nationale. Ce projet de loi vise la prorogation exceptionnelle des mandats des députés et des conseillers municipaux.",
      "Le gouvernement justifie cette mesure par la nécessité d'alléger le calendrier électoral de 2026, qui s'annonçait particulièrement chargé. L'objectif est de garantir une organisation optimale et sereine des différents scrutins, évitant ainsi un chevauchement logistique complexe.",
      "L'opposition parlementaire a exprimé ses réserves, craignant que cette prorogation ne devienne une habitude. Cependant, le ministre a rassuré que cette mesure est encadrée par des dispositions constitutionnelles strictes et répond à un impératif d'ordre public et d'efficacité institutionnelle.",
      "Les débats en commission ont duré plusieurs heures, touchant aux questions de représentativité et de respect des échéances démocratiques. Le texte devrait être soumis au vote en séance plénière dans les prochains jours, avec une adoption probable compte tenu de la majorité confortable du parti au pouvoir.",
      "Pour les analystes politiques, cette décision s'inscrit dans une logique de stabilisation du climat social à l'approche des grandes échéances de 2027. Elle permettrait également d'achever certains chantiers prioritaires de la décentralisation avant le renouvellement des exécutifs locaux.",
    ],
    tags: ["Assemblée Nationale", "Élections", "Loi", "Politique", "Cameroun", "Mandat"]
  },
  "semaine-mondiale-argent": {
    id: "article-money-week",
    slug: "semaine-mondiale-argent",
    rubric: "ÉCONOMIE",
    rubricColor: "#0A8A43",
    isPremium: false,
    isSponsored: false,
    title: "Semaine mondiale de l’argent : Sensibilisation à l’éducation financière",
    subtitle: "Une initiative pour préparer la jeunesse camerounaise aux défis économiques de demain.",
    author: { name: "Jocelyne NDOUYOU", bio: "Journaliste Économie", avatar: "JN" },
    date: "24 Mars 2026",
    readTime: "4 min de lecture",
    views: "3 450",
    imageCaption: "Des écoliers lors d'un atelier pratique sur l'épargne.",
    image: "https://images.unsplash.com/photo-1518458028785-8fbcd101ebb9?auto=format&fit=crop&q=80&w=1200",
    content: [
      "L’édition 2026 de cette initiative d’éducation financière des jeunes au Cameroun a été officiellement lancée mercredi dernier à Yaoundé par le ministre de la Jeunesse et de l’Éducation Civique. Sous le thème 'Gérez votre argent, plantez votre avenir', la campagne vise à toucher plus de 500 000 jeunes.",
      "Tout au long de la semaine, des experts financiers et des banquiers parcourront les établissements scolaires pour animer des ateliers sur l'épargne, la gestion budgétaire et les dangers du surendettement précoce.",
      "Le ministre a souligné que l'inclusion financière commence par l'éducation. Dans un contexte de digitalisation croissante des services financiers, il est crucial que la jeunesse maîtrise les outils de paiement mobile et les principes de base de l'économie domestique.",
      "Des banques locales se sont associées à l'événement en proposant des produits d'épargne spécifiques pour les mineurs, avec des conditions avantageuses. L'objectif est de créer une culture de la prévoyance dès le plus jeune âge.",
      "Les parents sont également invités à participer à des séances d'information pour apprendre à transmettre de bonnes habitudes financières à leurs enfants. Le succès de cette semaine repose sur une approche communautaire et familiale.",
    ],
    tags: ["Money Week", "Éducation Financière", "Jeunesse", "Économie", "Cameroun"]
  },
  "garoua-elevation-spirituelle": {
    id: "article-garoua-ramadan",
    slug: "garoua-elevation-spirituelle",
    rubric: "SOCIÉTÉ",
    rubricColor: "#475467",
    isPremium: false,
    isSponsored: false,
    title: "Garoua: Appel à l’élévation spirituelle lors de la prière de l'Aïd",
    subtitle: "Des milliers de fidèles se sont rassemblés à la grande mosquée de Poumpoumré pour célébrer la fin du Ramadan.",
    author: { name: "DIKWE FODAMBELE", bio: "Correspondant Nord", avatar: "DF" },
    date: "24 Mars 2026",
    readTime: "5 min de lecture",
    views: "15 200",
    imageCaption: "Fidèles en prière à l'esplanade de la grande mosquée de Garoua.",
    image: "https://images.unsplash.com/photo-1596495573453-185936353835?auto=format&fit=crop&q=80&w=1200",
    content: [
      "Les fidèles musulmans de Garoua se sont retrouvés vendredi dernier au champ de prière à la grande mosquée de Poumpoumré pour la célébration de l’Aïd-el-fitr. Il fallait se lever de bonne heure pour espérer trouver une place assise à l’esplanade, tant la ferveur était à son comble.",
      "L'imam, dans son prêche de circonstance, a insisté sur les valeurs de paix, de tolérance et de partage. Il a exhorté la communauté à maintenir les bonnes habitudes acquises durant le mois sacré du Ramadan, notamment la piété et l'assistance aux nécessiteux.",
      "Le gouverneur de la région du Nord a honoré la cérémonie de sa présence, apportant le message de réconfort et de cohésion nationale du Chef de l'État. Il a salué le climat de sérénité dans lequel se sont déroulées les célébrations dans toute la région.",
      "Après la prière, les familles se sont dispersées pour des réjouissances privées, marquées par l'échange de cadeaux et de repas communautaires. L'ambiance dans les quartiers de Garoua était festive, rythmée par les visites de courtoisie aux aînés.",
      "Cette célébration a également été l'occasion pour les dignitaires religieux de prier pour la stabilité du pays et pour des récoltes abondantes dans la région du Nord, pilier agricole de la nation.",
    ],
    tags: ["Garoua", "Ramadan", "Islam", "Société", "Cameroun", "Religion"]
  },
  "guinness-super-league": {
    id: "article-sports-guinness",
    slug: "guinness-super-league",
    rubric: "SPORTS",
    rubricColor: "#D97706",
    isPremium: false,
    isSponsored: false,
    title: "Guinness Super League: Fc Ebolowa, en mode solo",
    subtitle: "Le club du Sud creuse l'écart en tête du championnat de football féminin après une sixième journée riche en buts.",
    author: { name: "Priscille Moadougou", bio: "Chroniqueur Sports", avatar: "PM" },
    date: "24 Mars 2026",
    readTime: "5 min de lecture",
    views: "4 300",
    imageCaption: "Les joueuses du Fc Ebolowa célébrant leur victoire à domicile.",
    image: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=1200",
    content: [
      "La sixième journée du championnat de première division du football féminin, la Guinness Super League, s’est disputée samedi dernier dans quatre villes du pays. Le grand vainqueur de ce week-end est sans conteste le Fc Ebolowa.",
      "Avec une victoire écrasante de 3-0, le club confirme son statut de favori et prend ses distances avec ses poursuivants immédiats. Le jeu fluide et l'efficacité devant le but ont été les clés de ce succès devant un public enthousiaste.",
      "Ailleurs, les scores de parité ont dominé, notamment le choc entre les Louves Minproff et Éclair de Sa'a qui s'est soldé par un nul vierge. Ce résultat profite directement au leader qui s'échappe au classement général.",
      "Le niveau technique du championnat continue de progresser, attirant de plus en plus de spectateurs dans les stades. La Fédération Camerounaise de Football se félicite du dynamisme du football féminin, porté par des partenariats solides comme celui de Guinness.",
      "La prochaine journée s'annonce décisive pour les clubs du bas de tableau qui cherchent à s'extirper de la zone de relégation. La lutte pour le titre, quant à elle, semble de plus en plus se dessiner en faveur d'Ebolowa.",
    ],
    tags: ["Guinness Super League", "Football Féminin", "Sports", "Cameroun", "Fc Ebolowa"]
  },
  "orange-money-bango": {
    id: "article-orange-money",
    slug: "orange-money-bango",
    rubric: "ÉCONOMIE",
    rubricColor: "#0A8A43",
    isPremium: false,
    isSponsored: true,
    title: "Orange Money, ‘’Bango Bango’’ avec ses clients.",
    subtitle: "Le leader du paiement mobile au Cameroun lance une nouvelle campagne majeure de fidélisation.",
    author: { name: "Fogang", bio: "Expert Fintech", avatar: "FG" },
    date: "25 Mars 2026",
    readTime: "6 min de lecture",
    views: "22 100",
    imageCaption: "Affiche de la nouvelle campagne promotionnelle Orange Money.",
    image: "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&q=80&w=1200",
    content: [
      "Orange Money, leader du mobile money et tout premier Établissement de Paiement au Cameroun, lance une importante communication pour co-célébrer avec ses millions d'utilisateurs. Sous le slogan 'Bango Bango', la marque promet rapidité et accessibilité.",
      "Cette campagne ne se limite pas à l'affichage. Elle s'accompagne d'une refonte de l'interface utilisateur de l'application et de nouvelles fonctionnalités de paiement sans contact (QR Code) qui visent à simplifier les transactions quotidiennes dans les commerces de proximité.",
      "Le directeur général d'Orange Money Cameroun a déclaré que l'objectif est d'atteindre les 10 millions d'utilisateurs actifs d'ici fin 2026. L'inclusion financière reste le cheval de bataille de l'entreprise, en particulier dans les zones rurales déconnectées du système bancaire classique.",
      "Les clients ont salué la baisse des frais de transfert vers certains réseaux concurrents, une mesure stratégique pour renforcer la domination d'Orange sur le marché local. Des bonus de données mobiles sont également offerts pour chaque transaction effectuée via la nouvelle application.",
      "Pour les analystes de la Fintech, 'Bango Bango' illustre la guerre acharnée que se livrent les opérateurs de mobile money au Cameroun. L'innovation continue et le service client irréprochable seront les seuls juges de paix dans ce secteur en pleine ébullition.",
    ],
    tags: ["Orange Money", "Fintech", "Cameroun", "Économie numérique", "Paiement mobile"]
  },
  "annonces-legales": {
    id: "legal-notices-001",
    slug: "annonces-legales",
    rubric: "ANNONCES LÉGALES",
    rubricColor: "#1D2939",
    isPremium: true,
    isSponsored: false,
    title: "Ventes aux Enchères & Constitutions de Sociétés : Édition du 26 Mars 2026",
    subtitle: "Recueil officiel des actes juridiques, avis de clôture de liquidation et nominations de mandataires sociaux.",
    author: { name: "Service Juridique CT", bio: "Département des Annonces Légales", avatar: "SJ" },
    date: "26 Mars 2026",
    readTime: "15 min de lecture",
    views: "4 200",
    imageCaption: "Fac-similé du journal officiel des annonces légales (Archives).",
    image: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&q=80&w=1200",
    content: [
      "CONSTITUTION DE SOCIETE : Par acte sous seing privé en date à Douala du 20 mars 2026, il a été constitué une Société à Responsabilité Limitée dénommée 'CAMEROUN TECH HUB SARL'. Capital social : 1.000.000 FCFA. Siège social : Akwa, Douala. Objet : Conseil en informatique et développement d'applications mobiles.",
      "AVIS DE VENTE AUX ENCHÈRES PUBLIQUES : Il sera procédé le 05 avril 2026 à 10 heures précises, au Port Autonome de Kribi, à la vente aux enchères publiques de l'emprise foncière et des équipements de la société en liquidation 'AGRO-LOGISTICS SA'. Mise à prix : 150.000.000 FCFA.",
      "CHANGEMENT DE GÉRANCE : L'Assemblée Générale Extraordinaire de la société 'BTP CONSTRUCT SARL' réunie le 15 mars 2026 a pris acte de la démission de M. Atangana Paul et a nommé en remplacement Mme Ngo Bakot Marie en qualité de Gérante unique pour une durée indéterminée.",
      "LIQUIDATION JUDICIAIRE : Par jugement n°45/ADD du Tribunal de Grande Instance de Yaoundé, la société 'TRANSPORTS RÉUNIS' a été placée en liquidation judiciaire. Me ABENA Simon a été désigné en qualité de liquidateur. Les créanciers disposent d'un délai de deux mois pour produire leurs créances.",
      "MODIFICATION DU CAPITAL : La société 'INVEST CAMEROUN SA' au capital de 100.000.000 FCFA a décidé, par délibération du Conseil d'Administration, d'augmenter son capital d'une somme de 50.000.000 FCFA par émission d'actions nouvelles à libérer en numéraire.",
      "AVIS DE RECRUTEMENT DE COMMISSAIRE AUX COMPTES : Le groupement d'intérêt économique 'RÉSEAU ÉNERGIE AFRIQUE' lance un appel d'offres pour le recrutement d'un cabinet d'audit agréé CEMAC pour assurer le commissariat aux comptes pour les exercices 2026-2028.",
    ],
    tags: ["Juridique", "Société", "Enchères", "Cameroun", "Avis Officiel"]
  }
};
