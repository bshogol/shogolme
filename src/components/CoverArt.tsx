import { useState } from "react";
import { coverFallback, coverSrc } from "../lib/shelf";

export function CoverArt({ id, title, className }: { id: string; title: string; className?: string }) {
  const [src, setSrc] = useState(coverSrc(id));

  return (
    <img
      className={className}
      src={src}
      alt={`${title} cover`}
      width={400}
      height={600}
      loading="lazy"
      decoding="async"
      onError={() => {
        const fallback = coverFallback(id);
        if (src !== fallback) setSrc(fallback);
      }}
    />
  );
}
