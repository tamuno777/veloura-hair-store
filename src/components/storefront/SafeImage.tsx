import React, { useState } from 'react';
import { cn } from '../../lib/utils.ts';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  containerClassName?: string;
}

export function SafeImage({
  src,
  alt,
  className,
  containerClassName,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center bg-[#F2ECE4] text-[#6E6259] p-6 text-center',
          containerClassName,
          className
        )}
        role="img"
        aria-label={alt}
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="mb-2 opacity-50"
        >
          <path
            d="M16 4C11 10 9 16 11 22C12 25 14 27 16 28C18 27 20 25 21 22C23 16 21 10 16 4Z"
            stroke="#A67C52"
            strokeWidth="1.25"
          />
          <path
            d="M16 9C14 14 14 19 16 24"
            stroke="#C59B6D"
            strokeWidth="1.1"
          />
        </svg>
        <span className="text-xs tracking-wide text-[#6E6259] max-w-[180px] truncate">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}
