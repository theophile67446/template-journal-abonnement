"use client";

import { useState, useEffect, useCallback } from 'react';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

export interface Comment {
  id: string;
  documentId: string;
  articleId: string;
  author: string;
  email: string;
  content: string;
  timestamp: number;
  likes: number;
  dislikes: number;
  replies: Comment[];
  isActive: boolean;
  isPinned: boolean;
  parentId?: string;
}

function mapComment(item: any, articleId: string): Comment {
  return {
    id: String(item.id),
    documentId: item.documentId || String(item.id),
    articleId,
    author: item.authorName || "Anonyme",
    email: item.authorEmail || "",
    content: item.body || "",
    timestamp: item.createdAt ? new Date(item.createdAt).getTime() : Date.now(),
    likes: item.likes || 0,
    dislikes: item.dislikes || 0,
    replies: Array.isArray(item.replies)
      ? item.replies
          .filter((r: any) => r?.isActive !== false)
          .map((r: any) => mapComment(r, articleId))
      : [],
    isActive: item.isActive !== false,
    isPinned: !!item.isPinned,
    parentId: item.parent?.id ? String(item.parent.id) : undefined,
  };
}

export function useComments(articleId: string) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchComments = useCallback(async () => {
    if (!articleId) { setLoading(false); return; }
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        "filters[article][id][$eq]": articleId,
        "filters[parent][$null]": "true",
        "filters[isActive][$eq]": "true",
        "populate[replies][filters][isActive][$eq]": "true",
        "pagination[pageSize]": "100",
        "sort[0]": "createdAt:desc",
      });
      const res = await fetch(`${STRAPI_URL}/api/comments?${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setComments((data.data || []).map((item: any) => mapComment(item, articleId)));
    } catch (err) {
      console.error("useComments fetch error:", err);
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => { fetchComments(); }, [fetchComments]);

  const addComment = useCallback(async (
    author: string,
    email: string,
    content: string,
    parentId?: string
  ): Promise<void> => {
    const payload: any = {
      data: {
        authorName: author,
        authorEmail: email || undefined,
        body: content,
        article: Number(articleId),
        isActive: true,
        isPinned: false,
        likes: 0,
        dislikes: 0,
      },
    };
    if (parentId) payload.data.parent = Number(parentId);

    const res = await fetch(`${STRAPI_URL}/api/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || "Erreur lors de la publication du commentaire");
    }

    await fetchComments();
  }, [articleId, fetchComments]);

  const updateCommentVote = useCallback(async (
    commentId: string,
    voteType: "like" | "dislike"
  ) => {
    const findComment = (items: Comment[]): Comment | undefined => {
      for (const c of items) {
        if (c.id === commentId) return c;
        const found = findComment(c.replies);
        if (found) return found;
      }
    };
    const found = findComment(comments);
    if (!found) return;

    const newLikes = voteType === "like" ? found.likes + 1 : found.likes;
    const newDislikes = voteType === "dislike" ? found.dislikes + 1 : found.dislikes;

    // Optimistic update
    setComments(prev => {
      const update = (items: Comment[]): Comment[] =>
        items.map(c => {
          if (c.id === commentId) return { ...c, likes: newLikes, dislikes: newDislikes };
          return { ...c, replies: update(c.replies) };
        });
      return update(prev);
    });

    await fetch(`${STRAPI_URL}/api/comments/${commentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: { likes: newLikes, dislikes: newDislikes } }),
    }).catch(err => console.error("Vote update failed:", err));
  }, [comments]);

  const getSortedComments = useCallback((sortBy: "recent" | "popular" | "relevant") => {
    return [...comments].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      switch (sortBy) {
        case "recent":
          return b.timestamp - a.timestamp;
        case "popular":
          return (b.likes - b.dislikes) - (a.likes - a.dislikes);
        case "relevant": {
          const scoreA = (a.likes - a.dislikes) - (Date.now() - a.timestamp) / 86400000;
          const scoreB = (b.likes - b.dislikes) - (Date.now() - b.timestamp) / 86400000;
          return scoreB - scoreA;
        }
        default:
          return 0;
      }
    });
  }, [comments]);

  const getTotalCommentCount = useCallback(() => {
    const count = (items: Comment[]): number =>
      items.reduce((sum, c) => sum + 1 + count(c.replies), 0);
    return count(comments);
  }, [comments]);

  return {
    comments,
    loading,
    addComment,
    updateCommentVote,
    getSortedComments,
    getTotalCommentCount,
  };
}
