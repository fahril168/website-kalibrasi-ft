import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { Badge, Button, ConfirmDialog, EmptyState, Input, Pagination, Select, Table, Toast } from "../components/ui";

const ACCESS_LABELS = {
  full_access: ["Akses Terbuka", "success"],
  restricted: ["Sivitas FT", "primary"],
  metadata_only: ["Metadata saja", "warning"],
  abstract_only: ["Abstrak saja", "neutral"],
};
const DOCUMENT_TYPES = [
  ["skripsi", "Skripsi"],
  ["tugas_akhir", "Tugas akhir"],
  ["laporan_penelitian", "Laporan penelitian"],
  ["publikasi_dosen", "Publikasi dosen"],
  ["prosiding", "Prosiding"],
  ["karya_ilmiah_mahasiswa", "Karya ilmiah mahasiswa"],
  ["tesis", "Tesis"],
];
const errorMessage = (error) => error?.response?.data?.detail || "Permintaan gagal. Silakan coba lagi.";

export default function ManageRepositories() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [toast, setToast] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const queryClient = useQueryClient();
  const q = searchParams.get("q") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const documentType = searchParams.get("document_type") || "";
  const accessLevel = searchParams.get("access_level") || "";
  const params = { page, limit: 10, include_archived: searchParams.get("archived") === "true" };
  if (q) params.q = q;
  if (documentType) params.document_type = documentType;
  if (accessLevel) params.access_level = accessLevel;
  const repositories = useQuery({
    queryKey: ["manage-repositories", searchParams.toString()],
    queryFn: async () => (await api.get("/repositories", { params })).data,
  });
  const archive = useMutation({
    mutationFn: (id) => api.delete(`/repositories/${id}`),
    onSuccess: async () => {
      setToast("Karya ilmiah berhasil diarsipkan.");
      await queryClient.invalidateQueries({ queryKey: ["manage-repositories"] });
      await queryClient.invalidateQueries({ queryKey: ["repositories"] });
      await queryClient.invalidateQueries({ queryKey: ["repository-detail"] });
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

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Repositori Karya Ilmiah</h1>
          <p className="mt-1 font-body text-body-md text-on-surface-variant">
            Kelola metadata, naskah PDF, dan akses karya ilmiah sivitas Fakultas Teknik.
          </p>
        </div>
        <Link to="/manajemen-repositori/tambah" className="inline-flex items-center gap-2 rounded-button bg-primary px-4 py-2.5 font-label text-label-lg text-on-primary hover:bg-secondary">
          <Plus className="h-4 w-4" /> Tambah Karya Ilmiah
        </Link>
      </div>
      {archive.isError && (
        <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">
          {errorMessage(archive.error)}
        </p>
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
      <div className="grid gap-3 rounded-card border border-outline bg-surface p-4 md:grid-cols-[minmax(240px,1fr)_220px_220px_180px]">
        <form className="flex gap-2" onSubmit={(event) => {
          event.preventDefault();
          updateParams({ q: event.currentTarget.elements.q.value });
        }}>
          <Input containerClassName="flex-1" key={q} name="q" aria-label="Cari karya ilmiah" defaultValue={q} placeholder="Cari judul, penulis, atau pembimbing..." />
          <Button type="submit" variant="outline">Cari</Button>
        </form>
        <Select aria-label="Jenis dokumen" value={documentType} onChange={(event) => updateParams({ document_type: event.target.value })}>
          <option value="">Semua Jenis</option>
          {DOCUMENT_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Select aria-label="Status akses" value={accessLevel} onChange={(event) => updateParams({ access_level: event.target.value })}>
          <option value="">Semua Status Akses</option>
          {Object.entries(ACCESS_LABELS).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Select aria-label="Status arsip" value={searchParams.get("archived") || ""} onChange={(event) => updateParams({ archived: event.target.value })}>
          <option value="">Aktif</option>
          <option value="true">Termasuk arsip</option>
        </Select>
      </div>

      {repositories.isLoading ? (
        <p className="rounded-card border border-outline bg-surface p-6 font-body text-body-md text-on-surface-variant">Memuat repositori...</p>
      ) : repositories.isError ? (
        <p role="alert" className="rounded-card bg-danger-container p-5 font-body text-body-md text-on-danger-container">{errorMessage(repositories.error)}</p>
      ) : repositories.data.items.length === 0 ? (
        <EmptyState icon={Search} title="Karya ilmiah belum tersedia" description="Tambahkan karya baru atau ubah filter pencarian." />
      ) : (
        <Table headers={["Judul Karya Ilmiah", "Penulis / NIM", "Program Studi", "Jenis / Tahun", "Status Akses", "Aksi"]}>
          {repositories.data.items.map((item) => {
            const [accessLabel, variant] = ACCESS_LABELS[item.access_level] || ACCESS_LABELS.metadata_only;
            return (
              <tr key={item.id}>
                <td className="min-w-56 px-4 py-4">
                  <Link to={`/repositori-karya-ilmiah/${item.id}`} className="font-headline text-title-md text-on-surface hover:text-primary">
                    {item.title}
                  </Link>
                  <span className="block font-body text-body-sm text-on-surface-variant">
                    {item.has_file ? `PDF · ${(item.file_size / (1024 * 1024)).toFixed(1)} MB` : "Tanpa berkas"}
                  </span>
                </td>
                <td className="min-w-36 px-4 py-4 font-body text-body-sm text-on-surface">
                  {item.author_name}
                  <span className="mt-1 block font-mono text-label-md text-on-surface-variant">{item.student_number || "—"}</span>
                </td>
                <td className="px-4 py-4 font-body text-body-sm text-on-surface">{item.study_program?.name || "—"}</td>
                <td className="px-4 py-4 font-body text-body-sm text-on-surface">
                  {DOCUMENT_TYPES.find(([value]) => value === item.document_type)?.[1] || item.document_type}
                  <span className="block text-on-surface-variant">{item.publication_year || "—"}</span>
                </td>
                <td className="px-4 py-4"><Badge variant={variant}>{item.is_archived ? "Diarsipkan" : accessLabel}</Badge></td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <Link to={`/manajemen-repositori/${item.id}/edit`} aria-label={`Edit ${item.title}`} className="text-primary hover:text-secondary">
                      <Pencil className="h-4 w-4" />
                    </Link>
                    {!item.is_archived && (
                      <button
                        type="button"
                        aria-label={`Arsipkan ${item.title}`}
                        disabled={archive.isPending}
                        onClick={() => setConfirmDelete(item)}
                        className="text-danger hover:underline disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </Table>
      )}
      {repositories.isSuccess && repositories.data.pages > 1 && (
        <div className="flex justify-center">
          <Pagination current={page} total={repositories.data.pages} onPageChange={(value) => updateParams({ page: value })} />
        </div>
      )}

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => { archive.mutate(confirmDelete.id); setConfirmDelete(null); }}
        title="Arsipkan Repositori"
        message={confirmDelete ? `Arsipkan "${confirmDelete.title}"?` : ""}
        confirmLabel="Arsipkan"
        variant="danger"
      />
    </div>
  );
}
