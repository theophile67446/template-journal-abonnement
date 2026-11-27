"use client";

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
  const [imgFailed, setImgFailed] = React.useState(false);

  const showImage = !!imageUrl && !imgFailed;
  const iconSize = Math.round(sizePixels * 0.45);

  // Support rounded-2xl / rounded-xl for government page cards etc. (fall back to circle)
  const hasRounded2xl = className.includes('rounded-2xl') || className.includes('rounded-[2');
  const hasRoundedXl = !hasRounded2xl && (className.includes('rounded-xl') || className.includes('rounded-[1'));
  const roundedClass = hasRounded2xl ? 'rounded-2xl' : hasRoundedXl ? 'rounded-xl' : 'rounded-full';
  const borderClass = roundedClass === 'rounded-full' ? 'border-4' : 'border-2';
  const avatarContainerClass = `relative flex-shrink-0 overflow-hidden ${borderClass} border-white shadow-lg transition-transform hover:scale-105 ${roundedClass}`;

  // When not showing label, className (size + rounded) targets the avatar directly
  const wrapperClass = showLabel ? `flex flex-col items-center gap-2 ${className}` : className;

  return (
    <div className={wrapperClass}>
      {/* Avatar Container */}
      <div
        className={avatarContainerClass}
        style={{
          width: `${sizePixels}px`,
          height: `${sizePixels}px`,
          borderColor: 'rgba(255, 255, 255, 0.8)',
        }}
      >
        {showImage ? (
          <img
            src={imageUrl}
            alt={name}
            className="w-full h-full object-cover"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#F2F4F7]">
            <User
              className="text-[#98A2B3]"
              style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
              strokeWidth={1.5}
            />
          </div>
        )}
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
