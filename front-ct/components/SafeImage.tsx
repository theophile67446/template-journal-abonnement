"use client";

import { useState } from "react";

interface SafeImageProps {
  src: string;
  alt?: string;
  className?: string;
  fallback?: string;
  style?: React.CSSProperties;
}

export default function SafeImage({ src, alt = "", className, fallback, style }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed && !fallback) return null;

  return (
    <img
      src={failed ? fallback : src}
      alt={alt}
      className={className}
      style={style}
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}
