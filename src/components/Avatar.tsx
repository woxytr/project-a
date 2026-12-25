import React, { useEffect, useState } from 'react';

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
  className?: string;
}

const GRADIENT_PALETTES = [
  'from-[#62f9ee] via-[#3cdcd1] to-[#00716b] text-[#00201e]',
  'from-[#dcb8ff] via-[#9e47ff] to-[#7701d0] text-white',
  'from-[#62f9ee] via-[#7701d0] to-[#480081] text-white',
  'from-[#fce363] via-[#dec74a] to-[#736400] text-[#211b00]',
  'from-[#3cdcd1] via-[#292a2e] to-[#7701d0] text-white'
];

function getInitials(name: string): string {
  const clean = (name || 'WW').replace(/\(.*?\)/g, '').trim();
  if (!clean) return 'WW';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function getGradientForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return GRADIENT_PALETTES[hash % GRADIENT_PALETTES.length];
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-5 h-5 text-[9px]',
  sm: 'w-7 h-7 text-[10px]',
  md: 'w-8 h-8 text-xs',
  lg: 'w-10 h-10 text-xs',
  xl: 'w-12 h-12 text-sm',
  full: 'w-full h-full text-base'
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  className = ''
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const trimmedSrc = src?.trim() || '';
  const isValidUrl =
    Boolean(trimmedSrc) &&
    !trimmedSrc.includes('lh3.googleusercontent.com/aida-public') &&
    (trimmedSrc.startsWith('http://') ||
      trimmedSrc.startsWith('https://') ||
      trimmedSrc.startsWith('data:') ||
      trimmedSrc.startsWith('/'));

  const sizeClass = SIZE_CLASSES[size];

  if (isValidUrl && !hasError) {
    return (
      <img
        src={trimmedSrc}
        alt={name}
        onError={() => setHasError(true)}
        className={`${sizeClass} rounded-full object-cover flex-shrink-0 bg-[#292a2e] ${className}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={name}
      className={`${sizeClass} rounded-full flex-shrink-0 bg-gradient-to-br ${getGradientForName(
        name
      )} flex items-center justify-center font-headline-sm font-bold tracking-tight select-none ${className}`}
    >
      {getInitials(name)}
    </div>
  );
};
