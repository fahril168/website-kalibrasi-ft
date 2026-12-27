import { useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { api } from "../api";
import { Card, ConfirmDialog, Modal } from "../components/ui";

const STATUS_OPTIONS = [
  ["available", "Tersedia"],
  ["borrowed", "Dipinjam"],
  ["reserved", "Dipesan"],
  ["damaged", "Rusak"],
  ["lost", "Hilang"],
  ["withdrawn", "Ditarik"],
];

const CONDITION_OPTIONS = [
  ["good", "Baik"],
  ["fair", "Cukup"],
  ["damaged", "Rusak Ringan"],
  ["lost", "Hilang"],
];

const STATUS_BADGES = {
  available: "bg-success-container text-on-success-container",
  borrowed: "bg-warning-container text-on-warning-container",
  reserved: "bg-secondary-container text-on-secondary-container",
  damaged: "bg-danger-container text-on-danger-container",
  lost: "bg-danger-container text-on-danger-container",
  withdrawn: "bg-surface-subtle text-on-surface",
};

const STATUS_LABELS = Object.fromEntries(STATUS_OPTIONS);
const CONDITION_LABELS = Object.fromEntries(CONDITION_OPTIONS);

const EMPTY_FORM = {
  book_id: "",
  accession_number: "",
  rack_location: "",
  acquired_at: "",
  condition: "good",
  availability_status: "available",
};

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export default function ManageCopies() {
  const [copies, setCopies] = useState([]);
  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingCopy, setEditingCopy] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [statusCopy, setStatusCopy] = useState(null);
  const [statusDraft, setStatusDraft] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);

  const loadCopies = async (targetPage = page) => {
    setLoading(true);
    setError("");
    try {
      const params = { page: targetPage, limit: 20 };
      if (query.trim()) params.q = query.trim();
      if (statusFilter) params.availability_status = statusFilter;
      const [copyResult, bookResult] = await Promise.all([
        api.get("/book-copies", { params }),
        api.get("/books", { params: { page: 1, limit: 100, sort: "title" } }),
      ]);
      setCopies(copyResult.data.items || []);
      setTotal(copyResult.data.total || 0);
      setPage(copyResult.data.page || targetPage);
      setPages(copyResult.data.pages || 1);
      setBooks(bookResult.data.items || []);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Eksemplar tidak dapat dimuat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCopies(page);
  }, [page, statusFilter]);

  const setField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const openCreate = () => {
    setEditingCopy(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (copy) => {
    setEditingCopy(copy);
    setForm({
      book_id: String(copy.book_id),
      accession_number: copy.accession_number || "",
      rack_location: copy.rack_location || "",
      acquired_at: copy.acquired_at || "",
      condition: copy.condition || "good",
      availability_status: copy.availability_status || "available",
    });
    setFormOpen(true);
  };

  const openStatus = (copy) => {
    setStatusCopy(copy);
    setStatusDraft(copy.availability_status || "available");
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        accession_number: form.accession_number.trim(),
        rack_location: form.rack_location.trim() || null,
        acquired_at: form.acquired_at || null,
        condition: form.condition,
        availability_status: form.availability_status,
      };
      if (!payload.accession_number) {
        setError("Nomor akses/barcode wajib diisi.");
        return;
      }
      if (editingCopy) {
        await api.put(`/books/${form.book_id}/copies/${editingCopy.id}`, payload);
        setNotice("Eksemplar berhasil diperbarui.");
      } else {
        await api.post(`/books/${form.book_id}/copies`, payload);
        setNotice("Eksemplar berhasil ditambahkan.");
      }
      setFormOpen(false);
      setEditingCopy(null);
      setForm(EMPTY_FORM);
      await loadCopies(page);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Eksemplar gagal disimpan.");
    } finally {
      setSaving(false);
    }
  };

  const saveStatus = async () => {
    if (!statusCopy) return;
    setError("");
    setNotice("");
    try {
      await api.put(`/books/${statusCopy.book_id}/copies/${statusCopy.id}`, {
        availability_status: statusDraft,
      });
      setNotice("Status eksemplar berhasil diperbarui.");
      setStatusCopy(null);
      await loadCopies(page);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Status eksemplar gagal diperbarui.");
    }
  };

  const deleteCopy = (copy) => {
    setConfirmDelete({
      label: copy.accession_number,
      onConfirm: async () => {
        setError("");
        setNotice("");
        try {
          await api.delete(`/book-copies/${copy.id}`);
          setNotice("Eksemplar berhasil dihapus.");
          await loadCopies(page);
        } catch (requestError) {
          setError(requestError.response?.data?.detail || "Eksemplar gagal dihapus.");
        } finally {
          setConfirmDelete(null);
        }
      },
    });
  };

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    loadCopies(1);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Manajemen Eksemplar</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Pantau barcode, lokasi rak, tahun pengadaan, kondisi fisik, dan ketersediaan setiap salinan buku.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 self-start rounded-button bg-primary px-5 py-2.5 font-label text-label-md text-on-primary">
          <Plus className="h-4 w-4" /> Tambah Eksemplar
        </button>
      </div>

      {error && <p role="alert" className="rounded-card bg-danger-container p-4 text-on-danger-container">{error}</p>}
      {notice && <p role="status" className="rounded-card bg-success-container p-4 text-on-success-container">{notice}</p>}

      <Card className="p-4">
        <form onSubmit={applySearch} className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nomor akses atau judul buku..." className="field w-full pl-10" />
          </div>
          <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="field md:w-56">
            <option value="">Semua Status</option>
            {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button type="submit" className="rounded-button border border-outline-strong px-4 py-2.5 font-label text-label-md">Cari</button>
        </form>
      </Card>

      {loading ? (
        <p className="rounded-card border border-outline bg-surface p-5 font-body text-body-md text-on-surface-variant">Memuat eksemplar…</p>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline bg-surface-subtle">
                <tr>
                  <th className="px-5 py-3 font-label text-label-md">ID &amp; Barcode</th>
                  <th className="px-5 py-3 font-label text-label-md">Judul Buku</th>
                  <th className="px-5 py-3 font-label text-label-md">Lokasi Rak</th>
                  <th className="px-5 py-3 font-label text-label-md">Tgl Pengadaan</th>
                  <th className="px-5 py-3 font-label text-label-md">Kondisi</th>
                  <th className="px-5 py-3 font-label text-label-md">Ketersediaan</th>
                  <th className="px-5 py-3 text-right font-label text-label-md">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {copies.map((copy) => (
                  <tr key={copy.id} className="hover:bg-surface-subtle">
                    <td className="px-5 py-3.5">
                      <span className="block font-mono text-mono-md text-primary">{copy.id}</span>
                      <span className="font-mono text-mono-md text-on-surface-variant">{copy.accession_number}</span>
                    </td>
                    <td className="px-5 py-3.5 font-body text-body-sm font-medium">{copy.book_title}</td>
                    <td className="px-5 py-3.5 font-body text-body-sm">{copy.rack_location || "-"}</td>
                    <td className="px-5 py-3.5 font-body text-body-sm text-on-surface-variant">{formatDate(copy.acquired_at)}</td>
                    <td className="px-5 py-3.5 font-body text-body-sm">{CONDITION_LABELS[copy.condition] || copy.condition}</td>
                    <td className="px-5 py-3.5">
                      <span className={`rounded-full px-2.5 py-1 font-label text-label-sm ${STATUS_BADGES[copy.availability_status] || STATUS_BADGES.withdrawn}`}>
                        {STATUS_LABELS[copy.availability_status] || copy.availability_status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button type="button" onClick={() => openStatus(copy)} className="font-label text-label-sm text-primary hover:underline">Ubah Status</button>
                      <button type="button" onClick={() => openEdit(copy)} className="ml-3 font-label text-label-sm text-primary hover:underline">Edit</button>
                      <button type="button" onClick={() => deleteCopy(copy)} className="ml-3 font-label text-label-sm text-danger hover:underline">Hapus</button>
                    </td>
                  </tr>
                ))}
                {copies.length === 0 && (
                  <tr>
                    <td colSpan="7" className="px-5 py-8 text-center font-body text-body-sm text-on-surface-variant">Eksemplar tidak ditemukan.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <span className="font-body text-body-sm text-on-surface-variant">{total} eksemplar</span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-button border border-outline-strong px-3 py-2 disabled:opacity-50">Sebelumnya</button>
            <span className="font-label text-label-md">{page} / {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => setPage((current) => Math.min(pages, current + 1))} className="rounded-button border border-outline-strong px-3 py-2 disabled:opacity-50">Berikutnya</button>
          </div>
        </div>
      )}

      <Modal isOpen={formOpen} onClose={() => { setFormOpen(false); setEditingCopy(null); }} title={editingCopy ? "Edit Eksemplar" : "Tambah Eksemplar"}>
        <form onSubmit={submitForm} className="grid grid-cols-1 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Buku</span>
            <select value={form.book_id} onChange={setField("book_id")} required disabled={Boolean(editingCopy)} className="field">
              <option value="">Pilih buku</option>
              {books.map((book) => <option key={book.id} value={book.id}>{book.title}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Nomor Akses / Barcode</span>
            <input value={form.accession_number} onChange={setField("accession_number")} required className="field font-mono" />
          </label>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Lokasi Rak</span>
              <input value={form.rack_location} onChange={setField("rack_location")} className="field" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Tanggal Pengadaan</span>
              <input type="date" value={form.acquired_at} onChange={setField("acquired_at")} className="field" />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Kondisi</span>
              <select value={form.condition} onChange={setField("condition")} className="field">
                {CONDITION_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Ketersediaan</span>
              <select value={form.availability_status} onChange={setField("availability_status")} className="field">
                {STATUS_OPTIONS.filter(([value]) => value !== "withdrawn").map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setFormOpen(false); setEditingCopy(null); }} className="rounded-button border border-outline-strong px-4 py-2.5 font-label text-label-md">Batal</button>
            <button type="submit" disabled={saving} className="rounded-button bg-primary px-4 py-2.5 font-label text-label-md text-on-primary disabled:opacity-50">
              {saving ? "Menyimpan…" : editingCopy ? "Simpan Perubahan" : "Simpan Eksemplar"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(statusCopy)} onClose={() => setStatusCopy(null)} title="Ubah Status Eksemplar">
        {statusCopy && (
          <div className="flex flex-col gap-4">
            <p className="font-body text-body-sm text-on-surface-variant">{statusCopy.accession_number} · {statusCopy.book_title}</p>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Status</span>
              <select value={statusDraft} onChange={(event) => setStatusDraft(event.target.value)} className="field">
                {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStatusCopy(null)} className="rounded-button border border-outline-strong px-4 py-2.5 font-label text-label-md">Batal</button>
              <button type="button" onClick={saveStatus} className="rounded-button bg-primary px-4 py-2.5 font-label text-label-md text-on-primary">Simpan</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={confirmDelete?.onConfirm}
        title="Hapus Eksemplar"
        message={confirmDelete ? `Hapus eksemplar ${confirmDelete.label}?` : ""}
        confirmLabel="Hapus"
        variant="danger"
      />
    </div>
  );
}
