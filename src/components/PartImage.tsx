import { useState } from "react";
import { Wrench } from "lucide-react";

interface PartImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function PartImage({ src, alt, className = "" }: PartImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 text-zinc-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Wrench className="h-7 w-7 text-zinc-400" strokeWidth={1.6} />
        <span className="mt-2 px-3 text-center text-xs font-medium text-zinc-500 line-clamp-1">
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
      className={className}
      loading="lazy"
    />
  );
}
