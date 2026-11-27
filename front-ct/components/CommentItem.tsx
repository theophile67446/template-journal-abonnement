"use client";

import { useState } from 'react';
import { ThumbsUp, ThumbsDown, MessageCircle } from 'lucide-react';
import { Comment } from '@/hooks/useComments';
import CommentForm from './CommentForm';

interface ConnectedUser {
  name: string;
  email: string;
}

interface CommentItemProps {
  comment: Comment;
  onReply: (author: string, email: string, content: string, parentId: string) => Promise<void>;
  onLike: (commentId: string) => void;
  onDislike: (commentId: string) => void;
  isReply?: boolean;
  isSubmitting?: boolean;
  user?: ConnectedUser | null;
}

export default function CommentItem({
  comment,
  onReply,
  onLike,
  onDislike,
  isReply = false,
  isSubmitting = false,
  user,
}: CommentItemProps) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replying, setReplying] = useState(false);

  const handleReplySubmit = async (author: string, email: string, content: string) => {
    setReplying(true);
    try {
      await onReply(author, email, content, comment.id);
      setShowReplyForm(false);
    } finally {
      setReplying(false);
    }
  };

  const formatDate = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "À l'instant";
    if (minutes < 60) return `Il y a ${minutes}m`;
    if (hours < 24) return `Il y a ${hours}h`;
    if (days < 7) return `Il y a ${days}j`;
    return new Date(timestamp).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const getInitials = (name: string) =>
    name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className={`${isReply ? 'ml-4 md:ml-8 border-l-2 border-gray-200 pl-4 md:pl-6' : ''}`}>
      <div className={`${isReply ? 'py-4' : 'py-6 border-b border-gray-100 last:border-0'}`}>
        {/* Header */}
        <div className="flex items-start gap-4 mb-3">
          <div className="w-10 h-10 rounded-full bg-[#0A8A43] text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
            {getInitials(comment.author)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-bold text-[#1D2939]">{comment.author}</h4>
              <span className="text-xs text-[#667085]">{formatDate(comment.timestamp)}</span>
              {comment.isPinned && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-yellow-50 border border-yellow-200 rounded text-[10px] font-bold text-yellow-700">
                  Épinglé
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        <p className="text-[#475467] text-sm leading-relaxed mb-4 whitespace-pre-wrap break-words">
          {comment.content}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onLike(comment.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#667085] hover:text-[#0A8A43] hover:bg-gray-100 rounded transition-colors"
            >
              <ThumbsUp className="w-4 h-4" />
              {comment.likes > 0 && comment.likes}
            </button>
            <button
              onClick={() => onDislike(comment.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#667085] hover:text-red-600 hover:bg-gray-100 rounded transition-colors"
            >
              <ThumbsDown className="w-4 h-4" />
              {comment.dislikes > 0 && comment.dislikes}
            </button>
          </div>

          {!isReply && (
            <button
              onClick={() => setShowReplyForm(!showReplyForm)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#667085] hover:text-[#0A8A43] hover:bg-gray-100 rounded transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Répondre
            </button>
          )}
        </div>

        {/* Reply Form */}
        {showReplyForm && !isReply && (
          <div className="mt-4">
            <CommentForm
              onSubmit={handleReplySubmit}
              isReply={true}
              replyingTo={comment.author}
              onCancel={() => setShowReplyForm(false)}
              isLoading={replying}
              user={user}
            />
          </div>
        )}

        {/* Replies */}
        {comment.replies.length > 0 && (
          <div className="mt-4 space-y-0">
            {comment.replies.map((reply) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                onReply={onReply}
                onLike={onLike}
                onDislike={onDislike}
                isReply={true}
                isSubmitting={isSubmitting}
                user={user}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
