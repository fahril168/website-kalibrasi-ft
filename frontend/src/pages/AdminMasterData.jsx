import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { api } from "../api";
import { Button, Card, ConfirmDialog } from "../components/ui";

const TABS = [
  { id: "ddc", label: "Klasifikasi DDC" },
  { id: "document_types", label: "Jenis Dokumen" },
  { id: "academic_periods", label: "Periode Akademik" },
  { id: "rack_locations", label: "Lokasi Rak" },
];

const EMPTY_FORMS = {
  ddc: { code: "", name: "", description: "", is_active: true },
  document_types: { code: "", name: "", allowed_formats: "" },
  academic_periods: { code: "", name: "", start_date: "", end_date: "", is_active: true },
  rack_locations: { code: "", name: "", description: "" },
};

const endpoint = {
  ddc: "ddc",
  document_types: "document-types",
  academic_periods: "academic-periods",
  rack_locations: "rack-locations",
};

export default function AdminMasterData() {
  const [data, setData] = useState(null);
  const [active, setActive] = useState("ddc");
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORMS.ddc);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const load = async () => {
    setError("");
    try {
      const response = await api.get("/admin/master-data");
      setData(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Master data tidak dapat dimuat.");
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    setFormOpen(false);
    setEditingId(null);
    setQuery("");
    setForm(EMPTY_FORMS[active]);
  }, [active]);

  const rows = useMemo(() => {
    const source = data?.[active] || [];
    const normalized = query.trim().toLowerCase();
    if (!normalized) return source;
    return source.filter((item) =>
      [item.code, item.name, item.description, item.allowed_formats]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalized))
    );
  }, [active, data, query]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORMS[active]);
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({ ...EMPTY_FORMS[active], ...item });
    setFormOpen(true);
  };

  const setField = (field) => (event) => {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
  };

  const save = async (event) => {
    event.preventEvent?.();
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const path = `/admin/master-data/${endpoint[active]}`;
      if (editingId) await api.patch(`${path}/${editingId}`, form);
      else await api.post(path, form);
      setNotice(editingId ? "Data master berhasil diperbarui." : "Data master berhasil ditambahkan.");
      setFormOpen(false);
      setEditingId(null);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Data master gagal disimpan.");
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
          await api.delete(`/admin/master-data/${endpoint[active]}/${item.id}`);
          setNotice("Data master berhasil dihapus.");
          await load();
        } catch (requestError) {
          setError(requestError.response?.data?.detail || "Data master gagal dihapus.");
        } finally {
          setConfirmDelete(null);
        }
      },
    });
  };

  if (error && !data) return <Card><p role="alert" className="text-danger font-body text-body-md">{error}</p></Card>;
  if (!data) return <p className="font-body text-body-md text-on-surface-variant">Memuat master data...</p>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Master Data</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Kelola data referensi sistem: klasifikasi buku DDC, jenis dokumen, periode akademik, dan lokasi rak.
          </p>
        </div>
        <Button type="button" onClick={openCreate} className="self-start">
          <Plus className="h-4 w-4" /> Tambah Referensi
        </Button>
      </div>

      {error && <p role="alert" className="rounded-card bg-danger-container p-4 text-on-danger-container">{error}</p>}
      {notice && <p role="status" className="rounded-card bg-success-container p-4 text-on-success-container">{notice}</p>}

      <div className="flex flex-wrap gap-2 border-b border-outline" role="tablist">
        {TABS.map((tab) => (
          <button key={tab.id} type="button" role="tab" aria-selected={active === tab.id} onClick={() => setActive(tab.id)}
            className={`border-b-2 px-4 py-2.5 font-label text-label-md ${active === tab.id ? "border-primary text-primary" : "border-transparent text-on-surface-variant"}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {formOpen && (
        <form onSubmit={save} className="grid grid-cols-1 gap-4 rounded-card border border-outline bg-surface p-5 md:grid-cols-2">
          <label className="flex flex-col gap-1"><span className="font-label text-label-md">Kode</span><input value={form.code || ""} onChange={setField("code")} required className="field font-mono" /></label>
          <label className="flex flex-col gap-1"><span className="font-label text-label-md">Nama</span><input value={form.name || ""} onChange={setField("name")} required className="field" /></label>
          {active === "ddc" && <label className="flex flex-col gap-1 md:col-span-2"><span className="font-label text-label-md">Keterangan</span><input value={form.description || ""} onChange={setField("description")} className="field" /></label>}
          {active === "document_types" && <label className="flex flex-col gap-1 md:col-span-2"><span className="font-label text-label-md">Format Diizinkan</span><input value={form.allowed_formats || ""} onChange={setField("allowed_formats")} className="field" /></label>}
          {active === "academic_periods" && <>
            <label className="flex flex-col gap-1"><span className="font-label text-label-md">Tanggal Mulai</span><input type="date" value={form.start_date || ""} onChange={setField("start_date")} className="field" /></label>
            <label className="flex flex-col gap-1"><span className="font-label text-label-md">Tanggal Selesai</span><input type="date" value={form.end_date || ""} onChange={setField("end_date")} className="field" /></label>
          </>}
          {active === "rack_locations" && <label className="flex flex-col gap-1 md:col-span-2"><span className="font-label text-label-md">Keterangan</span><input value={form.description || ""} onChange={setField("description")} className="field" /></label>}
          {(active === "ddc" || active === "academic_periods") && <label className="flex items-center gap-2"><input type="checkbox" checked={form.is_active !== false} onChange={setField("is_active")} /> Aktif</label>}
          <div className="flex gap-2 md:col-span-2">
            <Button type="submit" disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</Button>
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Batal</Button>
          </div>
        </form>
      )}

      <Card className="overflow-hidden p-0">
        <div className="border-b border-outline p-5">
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari kode atau nama..." className="field w-full md:max-w-md" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-outline bg-surface-subtle">
              <tr>
                <th className="px-5 py-3 font-label text-label-md">Kode</th>
                <th className="px-5 py-3 font-label text-label-md">Nama</th>
                {active === "ddc" && <th className="px-5 py-3 font-label text-label-md">Keterangan</th>}
                {active === "document_types" && <th className="px-5 py-3 font-label text-label-md">Format</th>}
                {active === "academic_periods" && <th className="px-5 py-3 font-label text-label-md">Rentang</th>}
                {active === "rack_locations" && <th className="px-5 py-3 font-label text-label-md">Keterangan</th>}
                <th className="px-5 py-3 text-right font-label text-label-md">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {rows.map((item) => (
                <tr key={item.id} className="hover:bg-surface-subtle">
                  <td className="px-5 py-3.5 font-mono text-mono-md">{item.code}</td>
                  <td className="px-5 py-3.5 font-body text-body-sm font-medium">{item.name}</td>
                  {active === "ddc" && <td className="px-5 py-3.5 font-body text-body-sm text-on-surface-variant">{item.description || "-"}</td>}
                  {active === "document_types" && <td className="px-5 py-3.5 font-body text-body-sm text-on-surface-variant">{item.allowed_formats || "-"}</td>}
                  {active === "academic_periods" && <td className="px-5 py-3.5 font-body text-body-sm text-on-surface-variant">{item.start_date || "-"} – {item.end_date || "-"}</td>}
                  {active === "rack_locations" && <td className="px-5 py-3.5 font-body text-body-sm text-on-surface-variant">{item.description || "-"}</td>}
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <button type="button" onClick={() => openEdit(item)} className="mr-1 rounded-button border border-outline-strong px-2.5 py-1.5 font-label text-label-sm text-primary">Edit</button>
                    <button type="button" onClick={() => remove(item)} className="rounded-button border border-outline-strong px-2.5 py-1.5 font-label text-label-sm text-danger">Hapus</button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan="5" className="px-5 py-8 text-center font-body text-body-sm text-on-surface-variant">Belum ada data master.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={confirmDelete?.onConfirm}
        title="Hapus Data Master"
        message={confirmDelete ? `Hapus "${confirmDelete.name}"?` : ""}
        confirmLabel="Hapus"
        variant="danger"
      />
    </div>
  );
}
