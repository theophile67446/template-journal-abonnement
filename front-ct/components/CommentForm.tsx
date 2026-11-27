"use client";

import { useState } from 'react';
import { Send, AlertCircle, User } from 'lucide-react';

interface ConnectedUser {
  name: string;
  email: string;
}

interface CommentFormProps {
  onSubmit: (author: string, email: string, content: string) => void;
  isReply?: boolean;
  replyingTo?: string;
  onCancel?: () => void;
  isLoading?: boolean;
  user?: ConnectedUser | null;
}

export default function CommentForm({
  onSubmit,
  isReply = false,
  replyingTo,
  onCancel,
  isLoading = false,
  user,
}: CommentFormProps) {
  const isConnected = !!user?.name && !!user?.email;

  const [author, setAuthor] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const finalAuthor = isConnected ? user!.name : author;
    const finalEmail = isConnected ? user!.email : email;

    if (!finalAuthor.trim()) {
      setError('Veuillez entrer votre nom');
      return;
    }
    if (!finalEmail.trim()) {
      setError('Veuillez entrer votre email');
      return;
    }
    if (!finalEmail.includes('@')) {
      setError('Veuillez entrer un email valide');
      return;
    }
    if (!content.trim()) {
      setError('Veuillez écrire un commentaire');
      return;
    }
    if (content.length < 10) {
      setError('Le commentaire doit contenir au moins 10 caractères');
      return;
    }
    if (content.length > 5000) {
      setError('Le commentaire ne peut pas dépasser 5000 caractères');
      return;
    }

    onSubmit(finalAuthor, finalEmail, content);
    setContent('');
    if (!isConnected) {
      setAuthor('');
      setEmail('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`${isReply ? 'bg-gray-50 p-4 rounded-lg border border-gray-200' : 'bg-white'}`}>
      {/* Heading */}
      {!isReply && (
        <h3 className="text-lg font-bold text-[#1D2939] mb-6">Laisser un commentaire</h3>
      )}
      {isReply && (
        <p className="text-sm font-bold text-[#667085] mb-4">
          Répondre à <span className="text-[#0A8A43]">{replyingTo}</span>
        </p>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Connected user info */}
      {isConnected && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#0A8A43] text-white flex items-center justify-center font-bold text-xs shrink-0">
            {user!.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
          </div>
          <div>
            <p className="text-sm font-semibold text-[#1D2939]">Vous publiez en tant que {user!.name}</p>
            <p className="text-xs text-[#667085]">{user!.email}</p>
          </div>
        </div>
      )}

      {/* Name & Email fields — hidden when connected */}
      {!isConnected && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <input
            type="text"
            placeholder="Votre nom"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent text-sm"
            disabled={isLoading}
          />
          <input
            type="email"
            placeholder="Votre email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent text-sm"
            disabled={isLoading}
          />
        </div>
      )}

      {/* Textarea */}
      <div className="mb-4">
        <textarea
          placeholder="Écrivez votre commentaire ici... (minimum 10 caractères)"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={isReply ? 3 : 5}
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent text-sm resize-none"
          disabled={isLoading}
        />
        <p className="text-xs text-[#667085] mt-2">
          {content.length}/5000 caractères
        </p>
      </div>

      {/* Info */}
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-xs text-blue-700">
          💡 <span className="font-medium">Conseil :</span> Soyez respectueux et constructif. Les commentaires offensants seront supprimés.
        </p>
      </div>

      {/* Buttons */}
      <div className="flex gap-3 justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 text-[#475467] font-bold rounded hover:bg-gray-50 transition-colors text-sm disabled:opacity-50"
            disabled={isLoading}
          >
            Annuler
          </button>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" />
          {isLoading ? 'Envoi...' : isReply ? 'Répondre' : 'Publier le commentaire'}
        </button>
      </div>
    </form>
  );
}
