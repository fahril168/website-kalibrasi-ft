import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Info } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import BookCard from "../components/BookCard";
import BookCover from "../components/BookCover";
import { Badge, Button, Card } from "../components/ui";

function apiMessage(error) {
  return error?.response?.data?.detail || "Informasi buku belum dapat dimuat.";
}

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loanMessage, setLoanMessage] = useState("");
  const bookQuery = useQuery({
    queryKey: ["book-detail", id],
    queryFn: async () => (await api.get(`/books/${id}`)).data,
  });
  const relatedQuery = useQuery({
    queryKey: ["related-books", id],
    queryFn: async () => (await api.get(`/books/${id}/related`)).data,
    enabled: bookQuery.isSuccess,
  });

  if (bookQuery.isLoading) {
    return <div className="mx-auto max-w-[1280px] px-4 py-12 font-body text-body-md text-on-surface-variant">Memuat detail buku...</div>;
  }
  if (bookQuery.isError) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-12">
        <div role="alert" className="rounded-card border border-danger/30 bg-danger-container p-5 font-body text-body-md text-on-danger-container">
          {apiMessage(bookQuery.error)}
        </div>
        <Link to="/katalog-buku" className="mt-5 inline-flex items-center gap-2 font-label text-label-lg text-primary">
          <ArrowLeft className="h-4 w-4" /> Kembali ke katalog
        </Link>
      </div>
    );
  }

  const book = bookQuery.data;
  const submitLoan = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      const { data: copies } = await api.get(`/books/${id}/copies`);
      const availableCopy = copies.find((copy) => copy.availability_status === "available");
      if (!availableCopy) {
        setLoanMessage("Tidak ada eksemplar tersedia.");
        return;
      }
      await api.post("/loans", { copy_ids: [availableCopy.id] });
      setLoanMessage("Pengajuan peminjaman berhasil dibuat.");
    } catch (error) {
      setLoanMessage(error.response?.data?.detail || "Fitur peminjaman akan tersedia pada Tahap 02 KALIBRASI FT.");
    }
  };
  const available = book.available_copies > 0;
  const metadata = [
    ["Penerbit", book.publisher],
    ["Tahun terbit", book.publication_year],
    ["ISBN", book.isbn],
    ["Program studi", book.study_program?.name],
    ["Nomor rak", book.shelf_location],
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6 sm:py-10">
      <nav className="mb-5 flex flex-wrap items-center gap-2 font-body text-body-sm text-on-surface-variant" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-primary">Beranda</Link>
        <span>/</span>
        <Link to="/katalog-buku" className="hover:text-primary">Katalog Buku</Link>
        <span>/</span>
        <span className="text-on-surface">Detail Buku</span>
      </nav>

      <Card className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[330px_1fr]">
        <div>
          <div className="mx-auto h-[420px] max-w-[330px] overflow-hidden rounded-card border border-outline">
            <BookCover book={book} />
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-card border border-outline bg-surface-subtle p-4">
            <div>
              <p className="font-label text-label-md text-on-surface-variant">Lokasi rak</p>
              <p className="font-mono text-mono-md text-primary">{book.shelf_location || "Belum dicantumkan"}</p>
            </div>
            <Badge variant={available ? "success" : "warning"}>
              {available ? `${book.available_copies} tersedia` : "Tidak tersedia"}
            </Badge>
          </div>
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap gap-2">
            {book.category?.name && <Badge variant="primary">{book.category.name}</Badge>}
            {book.study_program?.name && <Badge>{book.study_program.name}</Badge>}
          </div>
          <h1 className="mt-3 font-headline text-headline-lg text-on-surface sm:text-[32px] sm:leading-[40px]">
            {book.title}
          </h1>
          <p className="mt-2 font-body text-body-lg text-on-surface-variant">
            {book.authors?.map((author) => author.name).join(", ") || "Penulis belum dicantumkan"}
          </p>

          {metadata.length > 0 && (
            <dl className="mt-6 grid gap-4 rounded-card border border-outline bg-surface-subtle p-4 sm:grid-cols-2 xl:grid-cols-3">
              {metadata.map(([label, value]) => (
                <div key={label}>
                  <dt className="font-label text-label-md text-on-surface-variant">{label}</dt>
                  <dd className="mt-1 break-words font-body text-body-md text-on-surface">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          <section className="mt-6">
            <h2 className="font-headline text-title-lg text-on-surface">Sinopsis &amp; Deskripsi</h2>
            <p className="mt-2 whitespace-pre-line font-body text-body-md leading-relaxed text-on-surface-variant">
              {book.description || "Deskripsi buku belum tersedia."}
            </p>
            {book.keywords && (
              <p className="mt-3 font-body text-body-sm text-on-surface-variant">
                Kata kunci: <span className="text-on-surface">{book.keywords}</span>
              </p>
            )}
          </section>

          <div className="mt-6 flex flex-col gap-3 rounded-card bg-primary-container p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="font-label text-label-lg text-on-primary-container">Informasi ketersediaan</p>
                <p className="mt-1 font-body text-body-sm text-on-primary-container">
                  {book.total_copies} eksemplar tercatat · {book.available_copies} tersedia di koleksi.
                </p>
              </div>
            </div>
            <Button type="button" onClick={submitLoan} disabled={book.available_copies < 1}>
              Ajukan Peminjaman
            </Button>
          </div>
          {loanMessage && <p role="status" className="mt-2 text-right font-body text-body-sm text-primary">{loanMessage}</p>}
        </div>
      </Card>

      <section className="mt-9">
        <h2 className="font-headline text-headline-md text-on-surface">Buku Terkait</h2>
        {relatedQuery.isLoading ? (
          <p className="mt-4 font-body text-body-sm text-on-surface-variant">Memuat buku terkait...</p>
        ) : relatedQuery.isError ? (
          <p role="alert" className="mt-4 font-body text-body-sm text-danger">{apiMessage(relatedQuery.error)}</p>
        ) : relatedQuery.data.length === 0 ? (
          <p className="mt-4 font-body text-body-sm text-on-surface-variant">Belum ada buku lain dalam kategori ini.</p>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {relatedQuery.data.map((related) => <BookCard key={related.id} book={related} compact />)}
          </div>
        )}
        <Link to="/katalog-buku" className="mt-6 inline-flex items-center gap-2 font-label text-label-lg text-primary">
          <BookOpen className="h-4 w-4" /> Kembali ke katalog
        </Link>
      </section>
    </div>
  );
}
