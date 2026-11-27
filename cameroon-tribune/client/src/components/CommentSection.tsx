import { useState } from 'react';
import { MessageSquare, ChevronDown } from 'lucide-react';
import { useComments } from '@/hooks/useComments';
import CommentForm from './CommentForm';
import CommentItem from './CommentItem';

interface CommentSectionProps {
  articleId: string;
  articleTitle: string;
}

export default function CommentSection({ articleId, articleTitle }: CommentSectionProps) {
  const {
    comments,
    loading,
    addComment,
    deleteComment,
    updateCommentVote,
    togglePinComment,
    getSortedComments,
    getTotalCommentCount,
  } = useComments(articleId);

  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'relevant'>('recent');
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (author: string, email: string, content: string) => {
    setIsSubmitting(true);
    // Simuler un délai de traitement
    await new Promise(resolve => setTimeout(resolve, 500));
    addComment(author, email, content);
    setIsSubmitting(false);
    setShowForm(false);
  };

  const handleReply = async (author: string, email: string, content: string, parentId: string) => {
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    addComment(author, email, content, parentId);
    setIsSubmitting(false);
  };

  const sortedComments = getSortedComments(sortBy);
  const totalComments = getTotalCommentCount();

  return (
    <section className="mt-16 pt-12 border-t-2 border-gray-200">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <MessageSquare className="w-6 h-6 text-[#0A8A43]" />
          <h2 className="text-2xl font-bold text-[#1D2939] font-serif">Commentaires</h2>
        </div>
        <p className="text-[#667085]">
          {totalComments === 0
            ? 'Soyez le premier à commenter cet article'
            : `${totalComments} commentaire${totalComments > 1 ? 's' : ''}`}
        </p>
      </div>

      {/* Comment Form */}
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="w-full mb-8 p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-[#0A8A43] hover:bg-[#F8F8F5] transition-colors text-left"
        >
          <p className="text-[#667085] font-medium">Ajouter un commentaire...</p>
        </button>
      )}

      {showForm && (
        <div className="mb-8">
          <CommentForm
            onSubmit={handleSubmit}
            isLoading={isSubmitting}
          />
        </div>
      )}

      {/* Sort Options */}
      {totalComments > 0 && (
        <div className="mb-8 flex items-center gap-4">
          <span className="text-sm font-bold text-[#667085] uppercase tracking-wider">Trier par :</span>
          <div className="flex gap-2">
            {(['recent', 'popular', 'relevant'] as const).map((option) => (
              <button
                key={option}
                onClick={() => setSortBy(option)}
                className={`px-4 py-2 rounded text-sm font-bold transition-colors ${
                  sortBy === option
                    ? 'bg-[#0A8A43] text-white'
                    : 'bg-gray-100 text-[#667085] hover:bg-gray-200'
                }`}
              >
                {option === 'recent' && 'Récents'}
                {option === 'popular' && 'Populaires'}
                {option === 'relevant' && 'Pertinents'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="text-center py-8">
          <div className="w-8 h-8 border-4 border-[#E8C21A] border-t-[#0A8A43] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-[#667085]">Chargement des commentaires...</p>
        </div>
      )}

      {/* Comments List */}
      {!loading && sortedComments.length > 0 && (
        <div className="space-y-0">
          {sortedComments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              onReply={handleReply}
              onDelete={deleteComment}
              onLike={() => updateCommentVote(comment.id, 'like')}
              onDislike={() => updateCommentVote(comment.id, 'dislike')}
              onPin={() => togglePinComment(comment.id)}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && totalComments === 0 && !showForm && (
        <div className="text-center py-12 bg-[#F8F8F5] rounded-lg border border-gray-200">
          <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-lg font-medium text-[#667085] mb-2">Aucun commentaire pour le moment</p>
          <p className="text-sm text-[#999999] mb-4">Soyez le premier à partager votre avis sur cet article</p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            Ajouter un commentaire
          </button>
        </div>
      )}

      {/* Moderation Info */}
      <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-xs text-blue-700">
          <span className="font-bold">📋 Modération :</span> Les commentaires sont modérés avant publication. Les messages offensants, spam ou hors sujet seront supprimés. Merci de respecter la charte de modération.
        </p>
      </div>
    </section>
  );
}
