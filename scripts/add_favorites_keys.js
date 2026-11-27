const fs = require('fs');
const frPath = 'C:/app/cameroun tribune/ct/front-ct/messages/fr.json';
const enPath = 'C:/app/cameroun tribune/ct/front-ct/messages/en.json';
const fr = JSON.parse(fs.readFileSync(frPath, 'utf8'));
const en = JSON.parse(fs.readFileSync(enPath, 'utf8'));

fr.favorites = {
  hero: {
    badge: "Ma bibliothèque",
    title: "Mes articles favoris",
    emptyDesc: "Vous n'avez pas encore sauvegardé d'articles. Parcourez nos rubriques et marquez vos articles préférés.",
    descSingular: "Retrouvez votre {count} article sauvegardé, organisé par rubrique et par date.",
    descPlural: "Retrouvez vos {count} articles sauvegardés, organisés par rubrique et par date.",
    stats: {
      articles: "Articles",
      premium: "Premium",
      rubrics: "Rubriques",
      readTime: "Lecture",
      min: "min"
    }
  },
  empty: {
    title: "Votre bibliothèque est vide",
    desc: "Sauvegardez des articles en cliquant sur l'icône pour les retrouver ici à tout moment.",
    discoverBtn: "Découvrir nos articles"
  },
  filters: {
    all: "Tout",
    type: "Type :",
    types: {
      all: "Tous",
      premium: "Premium",
      free: "Gratuits"
    }
  },
  controls: {
    selectAll: "Tout",
    selected: "{count} sélectionné",
    selectedPlural: "{count} sélectionnés",
    search: "Rechercher...",
    delete: "Supprimer ({count})",
    sortBy: {
      date: "Plus récent",
      rubric: "Par rubrique"
    },
    views: {
      grid: "Grille",
      list: "Liste",
      collections: "Collections"
    }
  },
  results: {
    count: "{count} résultat pour \"{query}\"",
    countPlural: "{count} résultats pour \"{query}\"",
    empty: "Aucun résultat trouvé",
    reset: "Réinitialiser les filtres"
  },
  card: {
    premium: "PREMIUM",
    remove: "Retirer des favoris",
    savedAt: "Sauvé le {date}",
    by: "Par {author}",
    read: "Lire"
  },
  footer: {
    lastAdded: "Dernier ajout : {date}",
    clearAll: "Vider la bibliothèque",
    confirmTitle: "Confirmer la suppression ?",
    yes: "Oui",
    no: "Non"
  }
};

en.favorites = {
  hero: {
    badge: "My library",
    title: "My favorite articles",
    emptyDesc: "You haven't saved any articles yet. Browse our sections and bookmark your favorite articles.",
    descSingular: "Find your {count} saved article, organized by section and date.",
    descPlural: "Find your {count} saved articles, organized by section and date.",
    stats: {
      articles: "Articles",
      premium: "Premium",
      rubrics: "Sections",
      readTime: "Reading",
      min: "min"
    }
  },
  empty: {
    title: "Your library is empty",
    desc: "Save articles by clicking on the icon to find them here at any time.",
    discoverBtn: "Discover our articles"
  },
  filters: {
    all: "All",
    type: "Type:",
    types: {
      all: "All",
      premium: "Premium",
      free: "Free"
    }
  },
  controls: {
    selectAll: "All",
    selected: "{count} selected",
    selectedPlural: "{count} selected",
    search: "Search...",
    delete: "Delete ({count})",
    sortBy: {
      date: "Newest",
      rubric: "By section"
    },
    views: {
      grid: "Grid",
      list: "List",
      collections: "Collections"
    }
  },
  results: {
    count: "{count} result for \"{query}\"",
    countPlural: "{count} results for \"{query}\"",
    empty: "No results found",
    reset: "Reset filters"
  },
  card: {
    premium: "PREMIUM",
    remove: "Remove from favorites",
    savedAt: "Saved on {date}",
    by: "By {author}",
    read: "Read"
  },
  footer: {
    lastAdded: "Last added: {date}",
    clearAll: "Clear library",
    confirmTitle: "Confirm deletion?",
    yes: "Yes",
    no: "No"
  }
};

fs.writeFileSync(frPath, JSON.stringify(fr, null, 2));
fs.writeFileSync(enPath, JSON.stringify(en, null, 2));

console.log('Favorites translation keys added successfully.');
