import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Barcode, Pencil } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import BookCover from "../components/BookCover";
import { Badge, Card, Table } from "../components/ui";

function statusVariant(status) {
  if (status === "available") return "success";
  if (status === "borrowed" || status === "reserved") return "warning";
  return "neutral";
}

export default function AdminBookDetail() {
  const { bookId } = useParams();
  const book = useQuery({
    queryKey: ["book-detail", bookId],
    queryFn: async () => (await api.get(`/books/${bookId}`)).data,
  });
  const copies = useQuery({
    queryKey: ["book-copies", bookId],
    queryFn: async () => (await api.get(`/books/${bookId}/copies`)).data,
    enabled: book.isSuccess,
  });

  if (book.isLoading) return <p className="font-body text-body-md text-on-surface-variant">Memuat data buku...</p>;
  if (book.isError) {
    return <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-md text-on-danger-container">
      {book.error?.response?.data?.detail || "Data buku tidak dapat dimuat."}
    </p>;
  }

  const item = book.data;
  const available = item.available_copies > 0;
  const metadata = [
    ["ISBN", item.isbn],
    ["Lokasi rak", item.shelf_location],
    ["Program studi", item.study_program?.name],
    ["Kata kunci", item.keywords],
  ].filter(([, value]) => value);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link to="/manajemen-buku" className="font-label text-label-md text-primary hover:text-secondary">Manajemen Buku</Link>
          <h1 className="mt-2 font-headline text-headline-lg text-on-surface">Detail Buku Admin</h1>
          <p className="mt-1 font-body text-body-md text-on-surface-variant">Metadata bibliografi dan daftar eksemplar fisik.</p>
        </div>
        <div className="flex gap-2">
          <Link to={`/manajemen-eksemplar?book_id=${item.id}`} className="inline-flex items-center gap-2 rounded-button border border-outline-strong bg-surface px-4 py-2.5 font-label text-label-md text-primary hover:bg-surface-subtle">
            <Barcode className="h-4 w-4" /> Kelola Eksemplar
          </Link>
          <Link to={`/manajemen-buku/${item.id}/edit`} className="inline-flex items-center gap-2 rounded-button bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary">
            <Pencil className="h-4 w-4" /> Edit Buku
          </Link>
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_280px]">
        <div className="flex flex-col gap-5">
          <Card className="grid gap-5 sm:grid-cols-[145px_1fr]">
            <div className="h-52 overflow-hidden rounded-sm border border-outline">
              <BookCover book={item} />
            </div>
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="success">Aktif di Katalog</Badge>
                {item.category?.name && <Badge variant="primary">{item.category.name}</Badge>}
              </div>
              <h2 className="mt-3 font-headline text-headline-md text-on-surface">{item.title}</h2>
              <p className="mt-2 font-body text-body-md text-on-surface-variant">
                {item.authors?.map((author) => author.name).join(", ") || "Penulis belum dicantumkan"}
                {item.publisher ? ` · ${item.publisher}` : ""}
                {item.publication_year ? ` (${item.publication_year})` : ""}
              </p>
              {metadata.length > 0 && (
                <dl className="mt-5 grid gap-3 border-t border-outline pt-4 sm:grid-cols-2">
                  {metadata.map(([label, value]) => (
                    <div key={label}>
                      <dt className="font-label text-label-md text-on-surface-variant">{label}</dt>
                      <dd className="mt-1 break-words font-body text-body-sm text-on-surface">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {item.description && <p className="mt-4 whitespace-pre-line font-body text-body-sm text-on-surface-variant">{item.description}</p>}
            </div>
          </Card>

          <Card className="p-0">
            <div className="flex items-center justify-between gap-3 border-b border-outline px-5 py-4">
              <h2 className="font-headline text-title-lg text-on-surface">Daftar Eksemplar Fisik</h2>
              <span className="font-body text-body-sm text-on-surface-variant">{copies.data?.length ?? "—"} eksemplar</span>
            </div>
            {copies.isLoading ? (
              <p className="p-5 font-body text-body-sm text-on-surface-variant">Memuat eksemplar...</p>
            ) : copies.isError ? (
              <p role="alert" className="p-5 font-body text-body-sm text-danger">
                {copies.error?.response?.data?.detail || "Daftar eksemplar gagal dimuat."}
              </p>
            ) : copies.data.length === 0 ? (
              <p className="p-5 font-body text-body-sm text-on-surface-variant">Belum ada eksemplar terdaftar.</p>
            ) : (
              <Table headers={["Nomor Akses", "Kondisi", "Status"]} className="rounded-none border-0">
                {copies.data.map((copy) => (
                  <tr key={copy.id}>
                    <td className="px-4 py-3 font-mono text-body-sm text-on-surface">{copy.accession_number}</td>
                    <td className="px-4 py-3 font-body text-body-sm text-on-surface">{copy.condition}</td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant(copy.availability_status)}>{copy.availability_status}</Badge>
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>

        <Card>
          <h2 className="font-headline text-title-lg text-on-surface">Ringkasan Stok</h2>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-card border border-outline bg-surface-subtle p-3 text-center">
              <p className="font-headline text-title-lg text-on-surface">{item.total_copies}</p>
              <p className="font-body text-body-sm text-on-surface-variant">Total</p>
            </div>
            <div className={`rounded-card border p-3 text-center ${available ? "border-success/20 bg-success-container" : "border-warning/20 bg-warning-container"}`}>
              <p className="font-headline text-title-lg text-on-surface">{item.available_copies}</p>
              <p className="font-body text-body-sm text-on-surface-variant">{available ? "Tersedia" : "Tidak tersedia"}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
