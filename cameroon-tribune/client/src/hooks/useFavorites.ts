/**
 * Hook useFavorites — Gestion des articles favoris
 * 
 * Stockage local (localStorage) pour persister les favoris entre les sessions.
 * Synchronisation automatique entre les pages.
 * 
 * Structure d'un favori :
 * {
 *   id: string (unique identifier)
 *   title: string
 *   rubric: string
 *   rubricColor: string
 *   isPremium: boolean
 *   date: string
 *   author: string
 *   excerpt: string
 *   imageUrl: string
 *   savedAt: number (timestamp)
 * }
 */

import { useState, useEffect, useCallback } from "react";

export interface FavoriteArticle {
  id: string;
  title: string;
  rubric: string;
  rubricColor: string;
  isPremium: boolean;
  date: string;
  author: string;
  excerpt: string;
  imageUrl: string;
  savedAt: number;
}

const STORAGE_KEY = "cameroon_tribune_favorites";

export function useFavorites() {
  const [favorites, setFavorites] = useState<FavoriteArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Charger les favoris depuis localStorage au montage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setFavorites(Array.isArray(parsed) ? parsed : []);
      }
    } catch (error) {
      console.error("Erreur lors du chargement des favoris:", error);
      setFavorites([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Sauvegarder les favoris dans localStorage à chaque changement
  useEffect(() => {
    if (!isLoading) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
      } catch (error) {
        console.error("Erreur lors de la sauvegarde des favoris:", error);
      }
    }
  }, [favorites, isLoading]);

  // Ajouter un article aux favoris
  const addFavorite = useCallback((article: FavoriteArticle) => {
    setFavorites((prev) => {
      // Vérifier si l'article est déjà en favoris
      const exists = prev.some((fav) => fav.id === article.id);
      if (exists) return prev;

      return [
        {
          ...article,
          savedAt: Date.now(),
        },
        ...prev,
      ];
    });
  }, []);

  // Supprimer un article des favoris
  const removeFavorite = useCallback((articleId: string) => {
    setFavorites((prev) => prev.filter((fav) => fav.id !== articleId));
  }, []);

  // Vérifier si un article est en favoris
  const isFavorite = useCallback(
    (articleId: string) => {
      return favorites.some((fav) => fav.id === articleId);
    },
    [favorites]
  );

  // Basculer le statut de favori (ajouter ou supprimer)
  const toggleFavorite = useCallback(
    (article: FavoriteArticle) => {
      if (isFavorite(article.id)) {
        removeFavorite(article.id);
      } else {
        addFavorite(article);
      }
    },
    [isFavorite, removeFavorite, addFavorite]
  );

  // Obtenir les favoris triés par date (plus récent en premier)
  const getFavoritesByDate = useCallback(() => {
    return [...favorites].sort((a, b) => b.savedAt - a.savedAt);
  }, [favorites]);

  // Obtenir les favoris triés par rubrique
  const getFavoritesByRubric = useCallback(() => {
    return [...favorites].sort((a, b) => a.rubric.localeCompare(b.rubric));
  }, [favorites]);

  // Filtrer les favoris par rubrique
  const getFavoritesByRubricName = useCallback(
    (rubricName: string) => {
      return favorites.filter(
        (fav) => fav.rubric.toLowerCase() === rubricName.toLowerCase()
      );
    },
    [favorites]
  );

  // Filtrer les favoris premium
  const getPremiumFavorites = useCallback(() => {
    return favorites.filter((fav) => fav.isPremium);
  }, [favorites]);

  // Filtrer les favoris gratuits
  const getFreeFavorites = useCallback(() => {
    return favorites.filter((fav) => !fav.isPremium);
  }, [favorites]);

  // Supprimer tous les favoris
  const clearAllFavorites = useCallback(() => {
    setFavorites([]);
  }, []);

  // Compter les favoris
  const count = favorites.length;
  const premiumCount = getPremiumFavorites().length;
  const freeCount = getFreeFavorites().length;

  return {
    favorites,
    isLoading,
    count,
    premiumCount,
    freeCount,
    addFavorite,
    removeFavorite,
    isFavorite,
    toggleFavorite,
    getFavoritesByDate,
    getFavoritesByRubric,
    getFavoritesByRubricName,
    getPremiumFavorites,
    getFreeFavorites,
    clearAllFavorites,
  };
}
