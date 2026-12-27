import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Plus, Search, X } from "lucide-react";
import { api } from "../api";
import { Card, Modal } from "../components/ui";

const CATEGORIES = [
  "Referensi Skripsi",
  "Akses Jurnal",
  "Bebas Pustaka",
  "Peminjaman",
];

const CATEGORY_LABELS = {
  "Referensi Skripsi": "Referensi Skripsi",
  "Akses Jurnal": "Akses Jurnal",
  "Akses Jurnal & E-Book": "Akses Jurnal",
  "Bebas Pustaka": "Bebas Pustaka",
  Peminjaman: "Peminjaman",
  "Informasi Layanan": "Informasi Layanan",
};

const STATUS_LABELS = {
  Open: "Aktif",
  Assigned: "Ditugaskan",
  "In Progress": "Diproses",
  Answered: "Balasan Baru",
  Closed: "Selesai",
};

const STATUS_BADGES = {
  Open: "bg-success-container text-on-success-container",
  Assigned: "bg-secondary-container text-on-secondary-container",
  "In Progress": "bg-warning-container text-on-warning-container",
  Answered: "bg-success-container text-on-success-container",
  Closed: "bg-surface-subtle text-on-surface",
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

export default function Consultations() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [form, setForm] = useState({
    title: "",
    category: "Referensi Skripsi",
    description: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setError("");
    setLoading(true);
    try {
      const { data } = await api.get("/consultations/my");
      setItems(data.items || []);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Gagal memuat konsultasi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return items.filter((item) => {
      const category = CATEGORY_LABELS[item.category] || item.category;
      const filterMatches = categoryFilter === "Semua" ||
        (categoryFilter === "Akses Jurnal" && category === "Akses Jurnal") ||
        category === categoryFilter;
      const searchMatches = !normalized ||
        item.title?.toLowerCase().includes(normalized) ||
        item.description?.toLowerCase().includes(normalized) ||
        String(item.id).includes(normalized);
      return filterMatches && searchMatches;
    });
  }, [categoryFilter, items, query]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!form.title.trim()) return setError("Judul/topik konsultasi wajib diisi.");
    if (!form.description.trim()) return setError("Pesan awal wajib diisi.");
    setSubmitting(true);
    try {
      const { data: ticket } = await api.post("/consultations", {
        category: form.category,
        title: form.title.trim(),
        description: form.description.trim(),
      });
      await api.post(`/consultations/${ticket.id}/messages`, {
        body: form.description.trim(),
      });
      setNotice("Konsultasi berhasil dikirim.");
      setModalOpen(false);
      setForm({ title: "", category: "Referensi Skripsi", description: "" });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Gagal membuat konsultasi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Konsultasi Pustakawan</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Diskusi langsung bersama pustakawan untuk bimbingan referensi, akses jurnal, dan administrasi.
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 self-start rounded-button bg-primary px-5 py-2.5 font-label text-label-md text-on-primary">
          <Plus className="h-4 w-4" /> Konsultasi Baru
        </button>
      </div>

      {error && <p role="alert" className="rounded-card bg-danger-container p-4 text-on-danger-container">{error}</p>}
      {notice && <p role="status" className="rounded-card bg-success-container p-4 text-on-success-container">{notice}</p>}

      <Card className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari topik atau nama pustakawan..."
            className="field w-full pl-10"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {["Semua", ...CATEGORIES.filter((category) => category !== "Peminjaman"), "Peminjaman"].map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setCategoryFilter(category === "Akses Jurnal" ? "Akses Jurnal" : category)}
              className={`rounded-full px-3.5 py-1.5 font-label text-label-sm ${
                categoryFilter === category
                  ? "bg-primary text-on-primary"
                  : "border border-outline-strong bg-background text-on-surface-variant"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <p>Memuat konsultasi…</p>
      ) : (
        <section className="flex flex-col gap-3">
          {filtered.map((item) => (
            <Link
              key={item.id}
              to={`/konsultasi-pustakawan/${item.id}`}
              className="flex flex-col justify-between gap-4 rounded-card border border-outline bg-surface p-5 transition-colors hover:border-secondary sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-md text-on-secondary-container">
                  P
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-mono-md text-primary">KONS-{String(item.id).padStart(4, "0")}</span>
                    <span className="rounded-full bg-accent-container px-2.5 py-0.5 font-label text-label-sm text-on-accent-container">
                      {CATEGORY_LABELS[item.category] || item.category}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${STATUS_BADGES[item.status] || "bg-surface-subtle text-on-surface"}`}>
                      {STATUS_LABELS[item.status] || item.status}
                    </span>
                  </div>
                  <h2 className="truncate font-headline text-title-md text-on-surface">{item.title}</h2>
                  <p className="truncate font-body text-body-sm text-on-surface-variant">{item.description}</p>
                </div>
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <p className="font-body text-body-sm text-on-surface-variant">{formatDate(item.created_at)}</p>
                <span className="inline-flex items-center gap-1 font-label text-label-sm text-primary">
                  Buka Percakapan <ChevronRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
          {filtered.length === 0 && (
            <Card className="p-10 text-center">
              <p className="font-headline text-title-md">Belum ada konsultasi</p>
              <p className="mt-1 font-body text-body-sm text-on-surface-variant">Ubah filter atau buat konsultasi baru.</p>
            </Card>
          )}
        </section>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Buat Topik Konsultasi Baru">
        {error && <p role="alert" className="mb-3 rounded-card bg-danger-container p-3 text-on-danger-container">{error}</p>}
        <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Judul / Topik Konsultasi</span>
            <input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} required className="field" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Kategori Layanan</span>
            <select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="field">
              {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="font-label text-label-md">Pesan Awal</span>
            <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} required rows="3" className="field" />
          </label>
          <div className="flex justify-end gap-3 sm:col-span-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-button border border-outline-strong px-4 py-2.5 font-label text-label-md">Batal</button>
            <button type="submit" disabled={submitting} className="rounded-button bg-primary px-5 py-2.5 font-label text-label-md text-on-primary disabled:opacity-50">
              {submitting ? "Mengirim…" : "Kirim Konsultasi"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
