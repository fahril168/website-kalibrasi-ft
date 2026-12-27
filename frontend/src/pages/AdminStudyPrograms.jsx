import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { api } from "../api";
import { Button, Card, ConfirmDialog } from "../components/ui";

const EMPTY_FORM = {
  name: "",
  code: "",
  degree: "",
  faculty: "",
  head_name: "",
  is_active: true,
};

export default function AdminStudyPrograms() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const load = async () => {
    setError("");
    try {
      const response = await api.get("/admin/study-programs");
      setItems(response.data.items || []);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Program studi tidak dapat dimuat.");
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return items.filter((item) =>
      !normalized ||
      [item.name, item.code, item.degree, item.faculty, item.head_name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalized))
    );
  }, [items, query]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
    setNotice("");
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name || "",
      code: item.code || "",
      degree: item.degree || "",
      faculty: item.faculty || "",
      head_name: item.head_name || "",
      is_active: Boolean(item.is_active),
    });
    setFormOpen(true);
    setNotice("");
  };

  const setField = (field) => (event) => {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
  };

  const save = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return setError("Nama program studi wajib diisi.");
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim() || null,
        degree: form.degree.trim() || null,
        faculty: form.faculty.trim() || null,
        head_name: form.head_name.trim() || null,
        is_active: form.is_active,
      };
      if (editingId) {
        await api.patch(`/admin/study-programs/${editingId}`, payload);
        setNotice("Program studi berhasil diperbarui.");
      } else {
        await api.post("/admin/study-programs", payload);
        setNotice("Program studi berhasil ditambahkan.");
      }
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Program studi gagal disimpan.");
    } finally {
      setSaving(false);
    }
  };

  const remove = (item) => {
    setConfirmDelete({
      name: item.name,
      onConfirm: async () => {
        setError("");
        setNotice("");
        try {
          await api.delete(`/admin/study-programs/${item.id}`);
          setNotice("Program studi berhasil dihapus.");
          await load();
        } catch (requestError) {
          setError(requestError.response?.data?.detail || "Program studi gagal dihapus.");
        } finally {
          setConfirmDelete(null);
        }
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Program Studi</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Kelola daftar program studi Fakultas Teknik Universitas Halu Oleo beserta jenjang dan ketua program studi.
          </p>
        </div>
        <Button type="button" onClick={openCreate} className="self-start">
          <Plus className="h-4 w-4" /> Tambah Program Studi
        </Button>
      </div>

      {error && <p role="alert" className="rounded-card bg-danger-container p-4 text-on-danger-container">{error}</p>}
      {notice && <p role="status" className="rounded-card bg-success-container p-4 text-on-success-container">{notice}</p>}

      {formOpen && (
        <form onSubmit={save} className="grid grid-cols-1 items-end gap-4 rounded-card border border-outline bg-surface p-5 md:grid-cols-2 xl:grid-cols-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Kode Prodi</span>
            <input value={form.code} onChange={setField("code")} className="field font-mono" placeholder="Contoh: E1E1" />
            <span className="font-body text-body-xs text-on-surface-variant">Kode ini dipakai sebagai prefix NIM untuk deteksi prodi otomatis.</span>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Nama Program Studi</span>
            <input value={form.name} onChange={setField("name")} required className="field" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Jenjang</span>
            <input value={form.degree} onChange={setField("degree")} className="field" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Fakultas</span>
            <input value={form.faculty} onChange={setField("faculty")} className="field" />
          </label>
          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="font-label text-label-md">Ketua Program Studi</span>
            <input value={form.head_name} onChange={setField("head_name")} className="field" />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_active} onChange={setField("is_active")} />
            <span className="font-label text-label-md">Aktif</span>
          </label>
          <div className="flex gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Simpan Prodi"}
            </Button>
            <Button type="button" variant="outline" onClick={() => { setFormOpen(false); setEditingId(null); setForm(EMPTY_FORM); }}>
              Batal
            </Button>
          </div>
        </form>
      )}

      <Card className="overflow-hidden p-0">
        <div className="border-b border-outline p-5">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari program studi..."
            aria-label="Cari program studi"
            className="field w-full md:max-w-md"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-outline bg-surface-subtle">
              <tr>
                <th className="px-5 py-3.5 font-label text-label-md">Kode</th>
                <th className="px-5 py-3.5 font-label text-label-md">Program Studi</th>
                <th className="px-5 py-3.5 font-label text-label-md">Jenjang</th>
                <th className="px-5 py-3.5 font-label text-label-md">Fakultas</th>
                <th className="px-5 py-3.5 font-label text-label-md">Ketua Program Studi</th>
                <th className="px-5 py-3.5 font-label text-label-md">Status</th>
                <th className="px-5 py-3.5 text-right font-label text-label-md">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-surface-subtle">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-mono-md">{item.code || "-"}</td>
                  <td className="px-5 py-3.5 font-body text-body-sm font-medium">{item.name}</td>
                  <td className="px-5 py-3.5 font-body text-body-sm">{item.degree || "-"}</td>
                  <td className="px-5 py-3.5 font-body text-body-sm text-on-surface-variant">{item.faculty || "-"}</td>
                  <td className="px-5 py-3.5 font-body text-body-sm">{item.head_name || "-"}</td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 font-label text-label-sm ${item.is_active ? "bg-success-container text-on-success-container" : "bg-danger-container text-on-danger-container"}`}>
                      {item.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <button type="button" onClick={() => openEdit(item)} className="mr-1 rounded-button border border-outline-strong px-2.5 py-1.5 font-label text-label-sm text-primary">Edit</button>
                    <button type="button" onClick={() => remove(item)} className="rounded-button border border-outline-strong px-2.5 py-1.5 font-label text-label-sm text-danger">Hapus</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-5 py-8 text-center font-body text-body-sm text-on-surface-variant">
                    {query ? "Tidak ada program studi yang cocok." : "Belum ada program studi."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={confirmDelete?.onConfirm}
        title="Hapus Program Studi"
        message={confirmDelete ? `Hapus program studi "${confirmDelete.name}"? Tindakan ini tidak dapat dibatalkan jika belum dipakai data lain.` : ""}
        confirmLabel="Hapus"
        variant="danger"
      />
    </div>
  );
}
