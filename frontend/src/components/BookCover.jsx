import React, { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { resolveAssetUrl } from "../api";

export default function BookCover({ book, className = "" }) {
  const [failed, setFailed] = useState(false);
  const coverSrc = resolveAssetUrl(book?.cover_image);

  useEffect(() => setFailed(false), [book?.cover_image]);

  if (coverSrc && !failed) {
    return (
      <img
        src={coverSrc}
        alt={`Sampul ${book?.title || "Buku"}`}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={`Sampul ${book.title} belum tersedia`}
      className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-container via-surface-subtle to-accent-container text-primary ${className}`}
    >
      <div className="flex h-[82%] w-[76%] flex-col items-center justify-between border border-primary/20 bg-surface/80 px-3 py-5 text-center shadow-sm">
        <span className="font-label text-label-sm uppercase tracking-[0.16em] text-secondary">
          KALIBRASI FT
        </span>
        <BookOpen className="h-10 w-10" strokeWidth={1.4} />
        <span className="line-clamp-3 font-headline text-title-md text-on-surface">
          {book.title}
        </span>
      </div>
    </div>
  );
}
