import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search,
  ArrowRight,
  FileX,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api } from "../api";
import { Button, Select } from "../components/ui";

const PAGE_SIZE = 9;

const ACCESS_STYLES = {
  public: { label: "Akses Terbuka", variant: "success", bgClass: "bg-success-container text-on-success-container" },
  restricted: { label: "Sivitas FT", variant: "primary", bgClass: "bg-primary-container text-on-primary-container" },
  external: { label: "Sumber Eksternal", variant: "neutral", bgClass: "bg-surface-subtle text-on-surface-variant" },
  metadata_only: { label: "Metadata Saja", variant: "warning", bgClass: "bg-warning-container text-on-warning-container" },
};

const DOC_TYPE_BADGES = {
  ebook: "bg-primary-container text-on-primary-container",
  ejournal: "bg-accent-container text-on-accent-container",
  artikel: "bg-accent-container text-on-accent-container",
  prosiding: "bg-primary-container text-on-primary-container",
  modul: "bg-secondary-container text-on-secondary-container",
  dokumen_akademik: "bg-surface-subtle text-on-surface",
  referensi_penelitian: "bg-surface-subtle text-on-surface",
};

function formatSize(bytes) {
  if (!bytes) return "PDF / Link";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DigitalCollectionList() {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get("q") || "";
  const parsedPage = Number(searchParams.get("page"));
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const documentType = searchParams.get("document_type") || "";
  const studyProgramId = searchParams.get("study_program_id") || "";
  const year = searchParams.get("publication_year") || "";

  const { data: filtersData } = useQuery({
    queryKey: ["digital-filters"],
    queryFn: async () => (await api.get("/digital-collections/filters")).data,
  });

  const { data: collections, isLoading, isError, error } = useQuery({
    queryKey: ["digital-collections", searchParams.toString()],
    queryFn: async () => {
      const params = {
        q,
        page,
        limit: PAGE_SIZE,
        document_type: documentType,
        study_program_id: studyProgramId,
        publication_year: year,
      };
      Object.keys(params).forEach(k => {
        if (!params[k]) delete params[k];
      });
      return (await api.get("/digital-collections", { params })).data;
    },
  });

  function updateParams(newParams) {
    const next = new URLSearchParams(searchParams);
    Object.entries(newParams).forEach(([key, value]) => {
      if (!value) next.delete(key);
      else next.set(key, String(value));
    });
    if (!newParams.page) next.set("page", "1");
    setSearchParams(next);
  }

  function handleReset() {
    setSearchParams({});
  }

  const resultStart = collections?.total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const resultEnd = collections?.total ? Math.min(page * PAGE_SIZE, collections.total) : 0;

  return (
    <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8 flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">Koleksi Digital</h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Akses e-book, jurnal ilmiah, prosiding seminar teknik, dan modul pembelajaran.
            </p>
          </div>
          {collections && (
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              Menampilkan {resultStart}–{resultEnd} dari {collections.total.toLocaleString("id-ID")} dokumen
            </span>
          )}
        </div>

        {/* Filter & Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParams({ q: e.target.q.value });
          }}
          className="bg-surface border border-outline rounded-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
        >
          <div className="lg:col-span-5 relative flex items-center">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Cari judul dokumen, penulis, atau topik..."
              className="w-full pl-10 pr-4 py-2 rounded-input border border-outline-strong bg-background text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
            />
          </div>
          <Select
            aria-label="Jenis Dokumen"
            value={documentType}
            onChange={(e) => updateParams({ document_type: e.target.value })}
            containerClassName="lg:col-span-3"
          >
            <option value="">Semua Jenis Dokumen</option>
            {filtersData?.document_types.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </Select>
          <Select
            aria-label="Program Studi"
            value={studyProgramId}
            onChange={(e) => updateParams({ study_program_id: e.target.value })}
            containerClassName="lg:col-span-2"
          >
            <option value="">Semua Prodi</option>
            {filtersData?.study_programs.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>
          <Select
            aria-label="Tahun Terbit"
            value={year}
            onChange={(e) => updateParams({ publication_year: e.target.value })}
            containerClassName="lg:col-span-2"
          >
            <option value="">Semua Tahun</option>
            {filtersData?.publication_years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </Select>
        </form>
      </section>

      {/* Digital Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-surface border border-outline rounded-card h-60 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="bg-danger-container text-on-danger-container p-6 rounded-card border border-danger/20">
          <p className="font-body text-body-md">Gagal memuat dokumen: {error?.response?.data?.detail || error.message}</p>
          <Button variant="outline" onClick={() => window.location.reload()} className="mt-4 border-danger/30 text-danger hover:bg-danger/10">Coba Lagi</Button>
        </div>
      ) : collections?.items.length === 0 ? (
        <div className="bg-surface border border-outline rounded-card p-10 text-center flex flex-col items-center gap-3">
          <FileX className="w-8 h-8 text-on-surface-variant" />
          <h3 className="font-headline text-title-lg text-on-surface">Dokumen digital tidak ditemukan</h3>
          <Button onClick={handleReset} className="mt-2">Reset Filter</Button>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {collections.items.map((item) => {
              const accessStyle = ACCESS_STYLES[item.access_level] || ACCESS_STYLES.metadata_only;
              const typeBadgeClass = DOC_TYPE_BADGES[item.document_type] || "bg-surface-subtle text-on-surface";
              return (
                <article key={item.id} className="bg-surface border border-outline rounded-card p-5 flex flex-col justify-between gap-4 hover:border-secondary transition-colors shadow-xs">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${typeBadgeClass}`}>
                        {item.document_type_label || item.document_type} {item.has_file ? `• ${item.file_format || "PDF"}` : item.access_level === "external" ? "• Link" : ""}
                      </span>
                      <span className={`font-label text-label-sm ${item.access_level === "public" ? "text-success" : item.access_level === "restricted" ? "text-primary" : "text-on-surface-variant"}`}>
                        {item.access_label || accessStyle.label}
                      </span>
                    </div>
                    <h2 className="font-title text-title-md text-on-surface line-clamp-2">{item.title}</h2>
                    <p className="font-body text-body-sm text-on-surface-variant line-clamp-1">
                      {item.authors || "Penulis Tidak Diketahui"} • {item.study_program?.name || "Fakultas Teknik"} • {item.publication_year || "—"}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant line-clamp-2 mt-1">
                      {item.abstract || "Tidak ada abstrak."}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-outline flex items-center justify-between">
                    <span className="font-mono text-label-sm text-on-surface-variant tabular-nums">
                      {formatSize(item.file_size)}
                    </span>
                    <Link
                      to={`/koleksi-digital/${item.id}`}
                      className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline"
                    >
                      <span>{item.access_level === "external" ? "Buka Tautan" : "Baca & Unduh"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Pagination */}
          {collections.pages > 1 && (
            <nav aria-label="Paginasi Koleksi Digital" className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-outline">
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                Halaman {page} dari {collections.pages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={page === 1}
                  onClick={() => updateParams({ page: page - 1 })}
                  className="p-2 rounded-button border border-outline bg-surface text-on-surface hover:bg-surface-subtle disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {[...Array(collections.pages)].map((_, i) => {
                  const p = i + 1;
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
                  disabled={page === collections.pages}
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
    </main>
  );
}
