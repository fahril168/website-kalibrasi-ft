import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, GraduationCap, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { Badge, Button, EmptyState, Input, Pagination, Select } from "../components/ui";

const PAGE_SIZE = 9;
const DOCUMENT_TYPES = [
  ["skripsi", "Skripsi"],
  ["tugas_akhir", "Tugas akhir"],
  ["laporan_penelitian", "Laporan penelitian"],
  ["publikasi_dosen", "Publikasi dosen"],
  ["prosiding", "Prosiding"],
  ["karya_ilmiah_mahasiswa", "Karya ilmiah mahasiswa"],
  ["tesis", "Tesis"],
];
const ACCESS_LABELS = {
  full_access: ["Akses Terbuka", "success"],
  restricted: ["Sivitas FT", "primary"],
  metadata_only: ["Metadata saja", "warning"],
  abstract_only: ["Abstrak saja", "neutral"],
};
const positiveInteger = (value, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};
const errorMessage = (error) =>
  error?.response?.data?.detail || "Repositori tidak dapat dimuat. Coba lagi.";

export default function RepositoryList() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") || "";
  const page = positiveInteger(searchParams.get("page"), 1);
  const limit = Math.min(100, positiveInteger(searchParams.get("limit"), PAGE_SIZE));
  const documentType = searchParams.get("document_type") || "";
  const studyProgramId = searchParams.get("study_program_id") || "";
  const year = searchParams.get("publication_year") || "";
  const params = { page, limit };
  if (q) params.q = q;
  if (documentType) params.document_type = documentType;
  if (studyProgramId) params.study_program_id = studyProgramId;
  if (year) params.publication_year = year;

  const repositories = useQuery({
    queryKey: ["repositories", user?.id, searchParams.toString()],
    queryFn: async () => (await api.get("/repositories", { params })).data,
  });
  const programs = useQuery({
    queryKey: ["repository-study-programs"],
    queryFn: async () => (await api.get("/study-programs")).data,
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

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Repositori Karya Ilmiah</h1>
          <p className="mt-1 font-body text-body-md text-on-surface-variant">
            Telusuri skripsi, tugas akhir, publikasi dosen, dan laporan penelitian Fakultas Teknik.
          </p>
        </div>
        {repositories.isSuccess && (
          <p className="font-body text-body-sm text-on-surface-variant">
            {repositories.data.total} karya ilmiah
          </p>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          updateParams({ q: event.currentTarget.elements.q.value });
        }}
        className="mt-5 grid gap-3 rounded-card border border-outline bg-surface p-4 md:grid-cols-[minmax(220px,1.5fr)_1fr_1fr_150px_auto]"
      >
        <Input
          key={q}
          name="q"
          aria-label="Cari karya ilmiah"
          defaultValue={q}
          placeholder="Cari judul, penulis, atau dosen pembimbing..."
        />
        <Select
          aria-label="Jenis karya ilmiah"
          value={documentType}
          onChange={(event) => updateParams({ document_type: event.target.value })}
        >
          <option value="">Semua Jenis</option>
          {DOCUMENT_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Select
          aria-label="Program studi"
          value={studyProgramId}
          onChange={(event) => updateParams({ study_program_id: event.target.value })}
        >
          <option value="">Semua Program Studi</option>
          {programs.data?.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
        </Select>
        <Input
          type="number"
          min="0"
          max="9999"
          aria-label="Tahun publikasi"
          value={year}
          onChange={(event) => updateParams({ publication_year: event.target.value })}
          placeholder="Semua Tahun"
        />
        <Button type="submit"><Search className="h-4 w-4" /> Cari</Button>
      </form>

      {repositories.isLoading ? (
        <p className="mt-5 rounded-card border border-outline bg-surface p-6 font-body text-body-md text-on-surface-variant">
          Memuat repositori...
        </p>
      ) : repositories.isError ? (
        <p role="alert" className="mt-5 rounded-card bg-danger-container p-5 font-body text-body-md text-on-danger-container">
          {errorMessage(repositories.error)}
        </p>
      ) : repositories.data.items.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={Search}
            title="Karya ilmiah tidak ditemukan"
            description="Ubah kata kunci atau filter untuk mencoba pencarian lain."
          />
        </div>
      ) : (
        <div className="mt-5 flex flex-col gap-4">
          {repositories.data.items.map((item) => {
            const [accessLabel, variant] = ACCESS_LABELS[item.access_level] || ACCESS_LABELS.metadata_only;
            const documentLabel = DOCUMENT_TYPES.find(([value]) => value === item.document_type)?.[1] || item.document_type;
            return (
              <article key={item.id} className="rounded-card border border-outline bg-surface p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">{documentLabel}</Badge>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {[item.study_program?.name, item.publication_year].filter(Boolean).join(" · ")}
                  </span>
                  <Badge variant={variant} className="ml-auto">{accessLabel}</Badge>
                </div>
                <Link
                  to={`/repositori-karya-ilmiah/${item.id}`}
                  className="mt-3 block font-headline text-title-lg text-on-surface hover:text-primary"
                >
                  {item.title}
                </Link>
                <p className="mt-2 font-body text-body-md text-on-surface-variant">
                  {item.author_name}
                  {item.student_number ? ` · ${item.student_number}` : ""}
                  {item.supervisor_name ? ` · Pembimbing: ${item.supervisor_name}` : ""}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-outline pt-3">
                  <span className="flex items-center gap-2 font-body text-body-sm text-on-surface-variant">
                    <GraduationCap className="h-4 w-4" />
                    {item.keywords || "Kata kunci belum dicantumkan"}
                  </span>
                  <Link
                    to={`/repositori-karya-ilmiah/${item.id}`}
                    className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:text-secondary"
                  >
                    Lihat Detail &amp; Abstrak <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {repositories.isSuccess && repositories.data.pages > 1 && (
        <div className="mt-6">
          <Pagination current={page} total={repositories.data.pages} onPageChange={(value) => updateParams({ page: value })} />
        </div>
      )}
      {programs.isError && (
        <p role="status" className="mt-3 font-body text-body-sm text-danger">Filter program studi gagal dimuat.</p>
      )}
    </div>
  );
}
