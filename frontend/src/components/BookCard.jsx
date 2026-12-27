import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Badge, Card } from "./ui";
import BookCover from "./BookCover";

export default function BookCard({ book, compact = false }) {
  const available = book.available_copies > 0;

  if (compact) {
    return (
      <Link to={`/buku/${book.id}`} className="group flex items-center gap-4 rounded-card border border-outline bg-surface p-4 hover:border-secondary">
        <div className="h-20 w-16 shrink-0 overflow-hidden rounded-sm">
          <BookCover book={book} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-label text-label-sm text-primary">
            {book.category?.name || "Buku Fakultas Teknik"}
            {book.publication_year ? ` · ${book.publication_year}` : ""}
          </p>
          <h3 className="mt-1 line-clamp-2 font-headline text-title-md text-on-surface group-hover:text-primary">
            {book.title}
          </h3>
          <p className="mt-1 truncate font-body text-body-sm text-on-surface-variant">
            {book.authors?.map((author) => author.name).join(", ") || "Penulis belum dicantumkan"}
          </p>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-on-surface-variant group-hover:text-primary" />
      </Link>
    );
  }

  return (
    <Card className="group overflow-hidden p-0 transition-colors hover:border-secondary">
      <Link to={`/buku/${book.id}`} className="block">
        <div className="h-56 overflow-hidden sm:h-64">
          <BookCover book={book} className="transition-transform duration-200 group-hover:scale-[1.02]" />
        </div>
        <div className="flex min-h-40 flex-col p-4">
          <p className="font-label text-label-sm text-primary">
            {book.category?.name || "Koleksi Buku"}
            {book.publication_year ? ` · ${book.publication_year}` : ""}
          </p>
          <h3 className="mt-2 line-clamp-2 font-headline text-title-md text-on-surface">
            {book.title}
          </h3>
          <p className="mt-1 line-clamp-1 font-body text-body-sm text-on-surface-variant">
            {book.authors?.map((author) => author.name).join(", ") || "Penulis belum dicantumkan"}
          </p>
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 border-t border-outline px-4 py-3">
        <Badge variant={available ? "success" : "warning"}>
          {available ? `Tersedia (${book.available_copies})` : "Tidak tersedia"}
        </Badge>
        <Link to={`/buku/${book.id}`} className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:text-secondary">
          Detail <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </Card>
  );
}
