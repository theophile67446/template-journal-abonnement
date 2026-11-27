import { useState, useEffect, useCallback } from 'react';

export interface Comment {
  id: string;
  articleId: string;
  author: string;
  email: string;
  avatar?: string;
  content: string;
  timestamp: number;
  likes: number;
  dislikes: number;
  replies: Comment[];
  isApproved: boolean;
  isPinned: boolean;
  parentId?: string;
}

const STORAGE_KEY = 'cameroon_tribune_comments';

export function useComments(articleId: string) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

  // Charger les commentaires depuis localStorage
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const allComments = JSON.parse(stored) as Comment[];
        const articleComments = allComments.filter(c => c.articleId === articleId && !c.parentId);
        setComments(articleComments);
      } catch (error) {
        console.error('Erreur lors du chargement des commentaires:', error);
      }
    }
    setLoading(false);
  }, [articleId]);

  // Sauvegarder les commentaires dans localStorage
  const saveToStorage = useCallback((updatedComments: Comment[]) => {
    const stored = localStorage.getItem(STORAGE_KEY);
    let allComments: Comment[] = [];
    
    if (stored) {
      try {
        allComments = JSON.parse(stored);
      } catch (error) {
        console.error('Erreur lors de la lecture du stockage:', error);
      }
    }

    // Remplacer les commentaires de cet article
    const otherComments = allComments.filter(c => c.articleId !== articleId);
    const flattenedComments = flattenComments(updatedComments);
    const newAllComments = [...otherComments, ...flattenedComments];
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newAllComments));
  }, [articleId]);

  // Aplatir les commentaires imbriqués pour le stockage
  const flattenComments = (comments: Comment[]): Comment[] => {
    const flattened: Comment[] = [];
    
    const flatten = (items: Comment[]) => {
      items.forEach(item => {
        flattened.push({
          ...item,
          replies: [], // Vider les réponses pour le stockage
        });
        if (item.replies.length > 0) {
          flatten(item.replies.map(r => ({ ...r, parentId: item.id })));
        }
      });
    };
    
    flatten(comments);
    return flattened;
  };

  // Reconstruire la hiérarchie des commentaires
  const rebuildHierarchy = (flatComments: Comment[]): Comment[] => {
    const commentMap = new Map<string, Comment>();
    const rootComments: Comment[] = [];

    flatComments.forEach(comment => {
      commentMap.set(comment.id, { ...comment, replies: [] });
    });

    flatComments.forEach(comment => {
      const commentNode = commentMap.get(comment.id)!;
      if (comment.parentId) {
        const parent = commentMap.get(comment.parentId);
        if (parent) {
          parent.replies.push(commentNode);
        }
      } else {
        rootComments.push(commentNode);
      }
    });

    return rootComments;
  };

  // Ajouter un commentaire
  const addComment = useCallback((
    author: string,
    email: string,
    content: string,
    parentId?: string
  ) => {
    const newComment: Comment = {
      id: `comment-${Date.now()}`,
      articleId,
      author,
      email,
      content,
      timestamp: Date.now(),
      likes: 0,
      dislikes: 0,
      replies: [],
      isApproved: true,
      isPinned: false,
      parentId,
    };

    setComments(prevComments => {
      if (parentId) {
        // Ajouter une réponse
        const addReplyToComment = (items: Comment[]): Comment[] => {
          return items.map(comment => {
            if (comment.id === parentId) {
              return { ...comment, replies: [...comment.replies, newComment] };
            }
            return {
              ...comment,
              replies: addReplyToComment(comment.replies),
            };
          });
        };
        const updated = addReplyToComment(prevComments);
        saveToStorage(updated);
        return updated;
      } else {
        // Ajouter un commentaire principal
        const updated = [newComment, ...prevComments];
        saveToStorage(updated);
        return updated;
      }
    });
  }, [articleId, saveToStorage]);

  // Supprimer un commentaire
  const deleteComment = useCallback((commentId: string) => {
    setComments(prevComments => {
      const deleteFromComments = (items: Comment[]): Comment[] => {
        return items
          .filter(c => c.id !== commentId)
          .map(c => ({
            ...c,
            replies: deleteFromComments(c.replies),
          }));
      };
      const updated = deleteFromComments(prevComments);
      saveToStorage(updated);
      return updated;
    });
  }, [saveToStorage]);

  // Liker/Disliker un commentaire
  const updateCommentVote = useCallback((
    commentId: string,
    voteType: 'like' | 'dislike'
  ) => {
    setComments(prevComments => {
      const updateVote = (items: Comment[]): Comment[] => {
        return items.map(c => {
          if (c.id === commentId) {
            return {
              ...c,
              likes: voteType === 'like' ? c.likes + 1 : c.likes,
              dislikes: voteType === 'dislike' ? c.dislikes + 1 : c.dislikes,
            };
          }
          return {
            ...c,
            replies: updateVote(c.replies),
          };
        });
      };
      const updated = updateVote(prevComments);
      saveToStorage(updated);
      return updated;
    });
  }, [saveToStorage]);

  // Épingler/Dépingler un commentaire
  const togglePinComment = useCallback((commentId: string) => {
    setComments(prevComments => {
      const togglePin = (items: Comment[]): Comment[] => {
        return items.map(c => {
          if (c.id === commentId) {
            return { ...c, isPinned: !c.isPinned };
          }
          return {
            ...c,
            replies: togglePin(c.replies),
          };
        });
      };
      const updated = togglePin(prevComments);
      saveToStorage(updated);
      return updated;
    });
  }, [saveToStorage]);

  // Obtenir les commentaires triés
  const getSortedComments = useCallback((sortBy: 'recent' | 'popular' | 'relevant') => {
    const sorted = [...comments].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;

      switch (sortBy) {
        case 'recent':
          return b.timestamp - a.timestamp;
        case 'popular':
          return (b.likes - b.dislikes) - (a.likes - a.dislikes);
        case 'relevant':
          // Combiner popularité et récence
          const scoreA = (a.likes - a.dislikes) + (Date.now() - a.timestamp) / 86400000;
          const scoreB = (b.likes - b.dislikes) + (Date.now() - b.timestamp) / 86400022;
          return scoreB - scoreA;
        default:
          return 0;
      }
    });
    return sorted;
  }, [comments]);

  // Obtenir le nombre total de commentaires (incluant les réponses)
  const getTotalCommentCount = useCallback(() => {
    const countReplies = (items: Comment[]): number => {
      return items.reduce((sum, c) => sum + 1 + countReplies(c.replies), 0);
    };
    return countReplies(comments);
  }, [comments]);

  return {
    comments,
    loading,
    addComment,
    deleteComment,
    updateCommentVote,
    togglePinComment,
    getSortedComments,
    getTotalCommentCount,
  };
}
