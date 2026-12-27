import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  LayoutGrid,
  List as ListIcon,
  BookX,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Library,
} from "lucide-react";
import { api, resolveAssetUrl } from "../api";
import { Badge, Button, Select } from "../components/ui";

const PAGE_SIZE = 9;

export default function BookCatalog({ studentView = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState("grid");

  const q = searchParams.get("q") || "";
  const parsedPage = Number(searchParams.get("page"));
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const study_program_id = searchParams.get("study_program_id") || "";
  const category_id = searchParams.get("category_id") || "";
  const publication_year = searchParams.get("publication_year") || "";
  const availability = searchParams.get("availability") || "";
  const sort = searchParams.get("sort") || "newest";

  const { data: filtersData } = useQuery({
    queryKey: ["catalog-filters", study_program_id, category_id],
    queryFn: async () =>
      (
        await api.get("/books/filters", {
          params: {
            study_program_id: study_program_id || undefined,
            category_id: category_id || undefined,
          },
        })
      ).data,
  });

  const { data: books, isLoading, isError, error } = useQuery({
    queryKey: ["books", searchParams.toString()],
    queryFn: async () => {
      const params = {
        q,
        page,
        limit: PAGE_SIZE,
        study_program_id,
        category_id,
        publication_year,
        availability,
        sort,
      };
      // Clean up empty params
      Object.keys(params).forEach(key => {
        if (params[key] === "" || params[key] === null) delete params[key];
      });
      return (await api.get("/books", { params })).data;
    },
  });

  function updateParams(newParams) {
    const next = new URLSearchParams(searchParams);
    Object.entries(newParams).forEach(([key, value]) => {
      if (value === "" || value === null) next.delete(key);
      else next.set(key, String(value));
    });
    if (!newParams.page) next.set("page", "1");
    setSearchParams(next);
  }

  function handleReset() {
    setSearchParams({});
  }

  const resultStart = books?.total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const resultEnd = books?.total ? Math.min(page * PAGE_SIZE, books.total) : 0;

  return (
    <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8 flex flex-col gap-6">
      {/* Page Heading & Search */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              {studentView ? "Cari Referensi" : "Katalog Buku"}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {studentView
                ? "Telusuri koleksi buku cetak dan temukan referensi sesuai bidang keilmuan Anda."
                : "Telusuri koleksi buku cetak Perpustakaan Fakultas Teknik Universitas Halu Oleo."}
            </p>
          </div>
          {books && (
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              Menampilkan {resultStart}–{resultEnd} dari {books.total.toLocaleString("id-ID")} buku
            </span>
          )}
        </div>

        {/* Search & Sort Toolbar */}
        <div className="bg-surface border border-outline rounded-card p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParams({ q: e.target.search.value });
            }}
            className="relative flex-1 flex items-center"
          >
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
            <input
              name="search"
              type="search"
              defaultValue={q}
              placeholder="Cari judul buku, penulis, atau ISBN..."
              className="w-full pl-10 pr-4 py-2 rounded-input border border-outline-strong bg-background text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none transition-all"
            />
          </form>
          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              aria-label="Urutkan katalog"
              value={sort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              containerClassName="w-auto"
              className="!w-auto min-w-[180px]"
            >
              <option value="newest">Terbaru</option>
              <option value="title">Judul (A–Z)</option>
              <option value="available">Tersedia Terbanyak</option>
            </Select>
            <div className="inline-flex rounded-button border border-outline bg-background p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-sm transition-colors ${
                  viewMode === "grid" ? "bg-surface text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-sm transition-colors ${
                  viewMode === "list" ? "bg-surface text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <ListIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Filters + Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-3 bg-surface border border-outline rounded-card p-5 flex flex-col gap-5 sticky top-20">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" /> Filter Katalog
            </h2>
            <button
              onClick={handleReset}
              type="button"
              className="font-label text-label-md text-primary hover:underline cursor-pointer flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          <div className="flex flex-col gap-4">
            <Select
              label="Program Studi"
              value={study_program_id}
              onChange={(e) => updateParams({ study_program_id: e.target.value })}
            >
              <option value="">Semua Program Studi</option>
              {filtersData?.study_programs.map((p) => (
                <option key={p.id} value={p.id}>{p.name}{p.degree ? ` (${p.degree})` : ""}</option>
              ))}
            </Select>

            <Select
              label="Kategori Koleksi"
              value={category_id}
              onChange={(e) => updateParams({ category_id: e.target.value })}
            >
              <option value="">Semua Kategori</option>
              {filtersData?.categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </Select>

            <Select
              label="Ketersediaan"
              value={availability}
              onChange={(e) => updateParams({ availability: e.target.value })}
            >
              <option value="">Semua Status</option>
              {filtersData?.availability.map((a) => (
                <option key={a.value} value={a.value}>{a.label}</option>
              ))}
            </Select>

            <Select
              label="Tahun Terbit"
              value={publication_year}
              onChange={(e) => updateParams({ publication_year: e.target.value })}
            >
              <option value="">Semua Tahun</option>
              {filtersData?.publication_years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </Select>
          </div>
        </aside>

        {/* Catalog Results */}
        <div className="lg:col-span-9 flex flex-col gap-6">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-surface border border-outline rounded-card h-[380px] animate-pulse" />
              ))}
            </div>
          ) : isError ? (
            <div className="bg-danger-container text-on-danger-container p-6 rounded-card border border-danger/20">
              <p className="font-body text-body-md">Gagal memuat katalog: {error?.response?.data?.detail || error.message}</p>
              <Button variant="outline" onClick={() => window.location.reload()} className="mt-4 border-danger/30 text-danger hover:bg-danger/10">Coba Lagi</Button>
            </div>
          ) : books?.items.length === 0 ? (
            <div className="bg-surface border border-outline rounded-card p-12 text-center flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-surface-subtle text-on-surface-variant flex items-center justify-center">
                <BookX className="w-8 h-8" />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="font-headline text-title-lg text-on-surface">Buku tidak ditemukan</h3>
                <p className="font-body text-body-md text-on-surface-variant max-w-md">
                  Tidak ada koleksi yang sesuai dengan kombinasi filter atau kata kunci Anda.
                </p>
              </div>
              <Button onClick={handleReset} className="mt-2">Reset Semua Filter</Button>
            </div>
          ) : (
            <>
              <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5" : "flex flex-col gap-4"}>
                {books.items.map((book) => (
                  <article
                    key={book.id}
                    className={`bg-surface border border-outline rounded-card overflow-hidden flex transition-all hover:border-secondary hover:shadow-sm ${
                      viewMode === "grid" ? "flex-col justify-between" : "flex-row h-40"
                    }`}
                  >
                    <div className={viewMode === "grid" ? "" : "flex flex-1"}>
                      <div className={`${viewMode === "grid" ? "aspect-[4/3] w-full" : "w-32 shrink-0"} bg-surface-subtle overflow-hidden border-b lg:border-b-0 border-outline relative`}>
                        {book.cover_image ? (
                          <img src={resolveAssetUrl(book.cover_image)} alt={book.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-outline-strong bg-surface-subtle">
                            <Library className="w-10 h-10 mb-2 opacity-20" />
                            <span className="text-[10px] font-bold uppercase text-center line-clamp-2 leading-tight px-2">{book.title}</span>
                          </div>
                        )}
                        {!book.is_available && (
                           <div className="absolute inset-0 bg-on-surface/40 flex items-center justify-center p-2">
                             <Badge variant="warning" className="text-[10px]">Dipinjam</Badge>
                           </div>
                        )}
                      </div>
                      <div className={`p-4 flex flex-col gap-1.5 ${viewMode === "grid" ? "" : "flex-1 justify-center"}`}>
                        <span className="font-label text-label-sm text-primary">
                          {book.study_program?.name || "Koleksi FT"} • {book.publication_year}
                        </span>
                        <h3 className={`font-title text-on-surface leading-tight ${viewMode === "grid" ? "text-title-md line-clamp-2" : "text-title-lg line-clamp-1"}`}>
                          {book.title}
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-variant line-clamp-1">
                          {book.authors.map((a) => a.name).join(", ") || "Penulis belum dicantumkan"}
                        </p>
                        {viewMode === "list" && (
                           <div className="mt-2 flex items-center gap-3">
                              <Badge variant={
                                book.availability_status === "available" ? "success" : "warning"
                              }>
                                {book.availability_badge}
                              </Badge>
                              <Link to={`/buku/${book.id}`} className="text-label-md text-primary font-label hover:underline flex items-center gap-1">
                                Detail <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                           </div>
                        )}
                      </div>
                    </div>
                    {viewMode === "grid" && (
                      <footer className="px-4 py-3 border-t border-outline flex items-center justify-between gap-2 bg-surface-subtle/30">
                        <Badge variant={
                          book.availability_status === "available" ? "success" : "warning"
                        }>
                          {book.availability_badge}
                        </Badge>
                        <Link
                          to={`/buku/${book.id}`}
                          className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
                        >
                          <span>Detail</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </footer>
                    )}
                  </article>
                ))}
              </div>

              {/* Pagination */}
              {books.pages > 1 && (
                <nav aria-label="Paginasi Katalog" className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-outline">
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    Halaman {page} dari {books.pages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      disabled={page === 1}
                      onClick={() => updateParams({ page: page - 1 })}
                      className="p-2 rounded-button border border-outline bg-surface text-on-surface hover:bg-surface-subtle disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {[...Array(books.pages)].map((_, i) => {
                       const p = i + 1;
                       if (books.pages > 7 && Math.abs(p - page) > 2 && p !== 1 && p !== books.pages) {
                          if (Math.abs(p - page) === 3) return <span key={p} className="px-2 opacity-50">...</span>;
                          return null;
                       }
                       return (
                        <button
                          key={p}
                          onClick={() => updateParams({ page: p })}
                          className={`min-w-[40px] h-10 rounded-button font-label text-label-md transition-all ${
                            page === p
                              ? "bg-primary text-on-primary shadow-sm"
                              : "border border-outline bg-surface text-on-surface hover:bg-surface-subtle"
                          }`}
                        >
                          {p}
                        </button>
                       );
                    })}
                    <button
                      disabled={page === books.pages}
                      onClick={() => updateParams({ page: page + 1 })}
                      className="p-2 rounded-button border border-outline bg-surface text-on-surface hover:bg-surface-subtle disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
