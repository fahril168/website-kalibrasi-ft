import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { api } from "../api";
import { Badge, Button, Card, ConfirmDialog, Input, Table, Toast } from "../components/ui";

function CategoryCount({ categoryId }) {
  const count = useQuery({
    queryKey: ["category-books-count", categoryId],
    queryFn: async () => (await api.get("/books", { params: { category_id: categoryId, page: 1, limit: 1 } })).data.total,
  });
  if (count.isLoading) return <span className="text-on-surface-variant">Memuat...</span>;
  if (count.isError) return <span role="status" className="text-danger">Gagal dimuat</span>;
  return <span>{count.data} buku</span>;
}

export default function ManageCategories() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: ["catalog-categories"],
    queryFn: async () => (await api.get("/categories")).data,
  });

  const saveCategory = useMutation({
    mutationFn: async () => {
      const payload = { name: name.trim(), description: description.trim() || null };
      return editing
        ? api.put(`/categories/${editing.id}`, payload)
        : api.post("/categories", payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["catalog-categories"] });
      await queryClient.invalidateQueries({ queryKey: ["public-categories"] });
      await queryClient.invalidateQueries({ queryKey: ["category-books-count"] });
      setName("");
      setDescription("");
      setEditing(null);
      setError("");
      setToast(editing ? "Kategori berhasil diperbarui." : "Kategori berhasil ditambahkan.");
    },
    onError: (failure) => setError(failure.response?.data?.detail || "Kategori gagal disimpan."),
  });
  const archiveCategory = useMutation({
    mutationFn: (id) => api.delete(`/categories/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["catalog-categories"] });
      await queryClient.invalidateQueries({ queryKey: ["public-categories"] });
      await queryClient.invalidateQueries({ queryKey: ["category-books-count"] });
      setToast("Kategori berhasil diarsipkan.");
    },
    onError: (failure) => setError(failure.response?.data?.detail || "Kategori gagal diarsipkan."),
  });

  function editCategory(category) {
    setEditing(category);
    setName(category.name);
    setDescription(category.description || "");
    setError("");
  }

  function resetForm() {
    setEditing(null);
    setName("");
    setDescription("");
    setError("");
  }

  function submit(event) {
    event.preventDefault();
    setError("");
    saveCategory.mutate();
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Kategori Koleksi</h1>
        <p className="mt-1 font-body text-body-md text-on-surface-variant">
          Kelompokkan buku berdasarkan jenis dan fungsinya, terpisah dari program studi.
        </p>
      </div>
      {error && <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">{error}</p>}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}

      <div className="grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card className="p-0">
          {categories.isLoading ? (
            <p className="p-5 font-body text-body-md text-on-surface-variant">Memuat kategori...</p>
          ) : categories.isError ? (
            <p role="alert" className="p-5 font-body text-body-md text-danger">
              {categories.error?.response?.data?.detail || "Kategori tidak dapat dimuat."}
            </p>
          ) : categories.data.length === 0 ? (
            <div className="p-5">
              <p className="font-body text-body-md text-on-surface-variant">Belum ada kategori aktif.</p>
            </div>
          ) : (
            <Table headers={["Nama Kategori", "Deskripsi", "Jumlah Koleksi", "Status", "Aksi"]} className="rounded-none border-0">
              {categories.data.map((category) => (
                <tr key={category.id}>
                  <td className="min-w-36 px-4 py-4 font-headline text-title-md text-on-surface">{category.name}</td>
                  <td className="min-w-44 px-4 py-4 font-body text-body-sm text-on-surface-variant">{category.description || "—"}</td>
                  <td className="px-4 py-4 font-body text-body-sm text-on-surface"><CategoryCount categoryId={category.id} /></td>
                  <td className="px-4 py-4"><Badge variant="success">Aktif</Badge></td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => editCategory(category)} aria-label={`Edit ${category.name}`} className="text-primary hover:text-secondary">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(category)}
                        disabled={archiveCategory.isPending}
                        aria-label={`Arsipkan ${category.name}`}
                        className="text-danger hover:underline disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-title-lg text-on-surface">
              {editing ? "Edit Kategori" : "Tambah Kategori Baru"}
            </h2>
            {editing && (
              <button type="button" onClick={resetForm} aria-label="Batal edit" className="rounded-button p-1.5 text-on-surface-variant hover:bg-surface-subtle">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
            <Input
              label="Nama Kategori *"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contoh: Buku Referensi"
              maxLength={100}
              required
            />
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Deskripsi Singkat</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={255}
                rows={4}
                placeholder="Jelaskan jenis atau fungsi koleksi..."
                className="field resize-y"
              />
            </label>
            <Button type="submit" disabled={saveCategory.isPending || !name.trim()}>
              {editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {saveCategory.isPending ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Kategori"}
            </Button>
          </form>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => { archiveCategory.mutate(confirmDelete.id); setConfirmDelete(null); }}
        title="Arsipkan Kategori"
        message={confirmDelete ? `Arsipkan kategori "${confirmDelete.name}"?` : ""}
        confirmLabel="Arsipkan"
        variant="danger"
      />
    </div>
  );
}
