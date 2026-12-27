import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";
import BookCover from "../components/BookCover";
import BookSearchBar from "../components/BookSearchBar";
import { Badge, Button, ConfirmDialog, EmptyState, Pagination, Select, Table, Toast } from "../components/ui";

const PAGE_SIZE = 10;
const positiveInteger = (value, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};
const errorMessage = (error) => error?.response?.data?.detail || "Permintaan gagal. Silakan coba lagi.";

export default function ManageBooks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [toast, setToast] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const query = searchParams.get("q") || "";
  const categoryId = searchParams.get("category_id") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = positiveInteger(searchParams.get("page"), 1);
  const limit = Math.min(100, positiveInteger(searchParams.get("limit"), PAGE_SIZE));
  const queryClient = useQueryClient();
  const params = { page, limit, sort };
  if (query) params.q = query;
  if (categoryId) params.category_id = categoryId;

  const books = useQuery({
    queryKey: ["manage-books", searchParams.toString()],
    queryFn: async () => (await api.get("/books", { params })).data,
  });
  const categories = useQuery({
    queryKey: ["catalog-categories"],
    queryFn: async () => (await api.get("/categories")).data,
  });
  const archive = useMutation({
    mutationFn: (id) => api.delete(`/books/${id}`),
    onSuccess: async () => {
      setToast("Buku berhasil diarsipkan.");
      await queryClient.invalidateQueries({ queryKey: ["manage-books"] });
      await queryClient.invalidateQueries({ queryKey: ["catalog-books"] });
      await queryClient.invalidateQueries({ queryKey: ["public-latest-books"] });
      await queryClient.invalidateQueries({ queryKey: ["book-detail"] });
    },
  });

  function updateParams(values) {
    const next = new URLSearchParams(searchParams);
    Object.entries(values).forEach(([key, value]) => {
      if (value === "" || value === null || value === undefined) next.delete(key);
      else next.set(key, String(value));
    });
    next.set("page", "1");
    setSearchParams(next);
  }

  function archiveBook(book) {
    setConfirmDelete(book);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Manajemen Buku</h1>
          <p className="mt-1 font-body text-body-md text-on-surface-variant">
            Kelola katalog buku fisik, metadata, sampul, dan status ketersediaan.
          </p>
        </div>
        <Link to="/manajemen-buku/tambah" className="inline-flex items-center gap-2 rounded-button bg-primary px-4 py-2.5 font-label text-label-lg text-on-primary hover:bg-secondary">
          <Plus className="h-4 w-4" /> Tambah Buku
        </Link>
      </div>

      {archive.isError && (
        <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">
          {errorMessage(archive.error)}
        </p>
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}

      <div className="grid gap-3 rounded-card border border-outline bg-surface p-4 md:grid-cols-[minmax(250px,1fr)_220px_210px]">
        <BookSearchBar
          key={query}
          initialValue={query}
          onSearch={(q) => updateParams({ q })}
          buttonText="Cari"
        />
        <Select
          aria-label="Filter kategori"
          value={categoryId}
          onChange={(event) => updateParams({ category_id: event.target.value })}
        >
          <option value="">Semua Kategori</option>
          {categories.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </Select>
        <Select
          aria-label="Urutkan buku"
          value={sort}
          onChange={(event) => updateParams({ sort: event.target.value })}
        >
          <option value="newest">Terbaru ditambahkan</option>
          <option value="available">Stok terbanyak</option>
          <option value="oldest">Terlama ditambahkan</option>
          <option value="title">Judul A–Z</option>
        </Select>
      </div>

      {books.isLoading ? (
        <p className="rounded-card border border-outline bg-surface p-6 font-body text-body-md text-on-surface-variant">Memuat data buku...</p>
      ) : books.isError ? (
        <p role="alert" className="rounded-card bg-danger-container p-5 font-body text-body-md text-on-danger-container">{errorMessage(books.error)}</p>
      ) : books.data.items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Buku tidak ditemukan"
          description="Ubah kata kunci atau reset filter untuk melihat seluruh katalog."
          children={
            <Button variant="outline" onClick={() => setSearchParams({ limit: String(PAGE_SIZE) })}>
              Reset Filter
            </Button>
          }
        />
      ) : (
        <Table
          headers={["Buku", "ISBN", "Kategori", "Stok", "Ketersediaan", "Aksi"]}
          className="bg-surface"
        >
          {books.data.items.map((book) => (
            <tr key={book.id} className="align-middle">
              <td className="min-w-[260px] px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-14 w-11 shrink-0 overflow-hidden rounded-sm border border-outline">
                    <BookCover book={book} />
                  </div>
                  <div className="min-w-0">
                    <Link to={`/manajemen-buku/${book.id}`} className="line-clamp-2 font-headline text-title-md text-on-surface hover:text-primary">
                      {book.title}
                    </Link>
                    <p className="mt-1 line-clamp-1 font-body text-body-sm text-on-surface-variant">
                      {book.authors?.map((author) => author.name).join(", ") || "Penulis belum dicantumkan"}
                    </p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 font-mono text-body-sm text-on-surface">{book.isbn || "—"}</td>
              <td className="px-4 py-3 font-body text-body-sm text-on-surface">{book.category?.name || "—"}</td>
              <td className="px-4 py-3 font-body text-body-sm text-on-surface tabular-nums">
                {book.available_copies} / {book.total_copies} eks.
              </td>
              <td className="px-4 py-3">
                <Badge variant={book.is_available ? "success" : "warning"}>
                  {book.availability_label}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3 font-label text-label-md">
                  <Link to={`/manajemen-buku/${book.id}`} className="text-primary hover:text-secondary">Detail</Link>
                  <Link to={`/manajemen-buku/${book.id}/edit`} aria-label={`Edit ${book.title}`} className="text-primary hover:text-secondary">
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => archiveBook(book)}
                    disabled={archive.isPending}
                    aria-label={`Arsipkan ${book.title}`}
                    className="text-danger hover:underline disabled:opacity-50"
                  >
                  Hapus
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      {books.isSuccess && books.data.pages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="font-body text-body-sm text-on-surface-variant">
            Menampilkan {(page - 1) * limit + 1}–{Math.min(page * limit, books.data.total)} dari {books.data.total} buku
          </p>
          <Pagination current={page} total={books.data.pages} onPageChange={(nextPage) => {
            const next = new URLSearchParams(searchParams);
            next.set("page", String(nextPage));
            setSearchParams(next);
          }} />
        </div>
      )}

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => { archive.mutate(confirmDelete.id); setConfirmDelete(null); }}
        title="Hapus Buku"
        message={confirmDelete ? `Hapus buku "${confirmDelete.title}"? Buku akan diarsipkan dan tidak tampil dalam katalog aktif.` : ""}
        confirmLabel="Hapus"
        variant="danger"
      />
    </div>
  );
}
