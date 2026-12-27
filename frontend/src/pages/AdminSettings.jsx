import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { api } from "../api";
import { Button } from "../components/ui";

const EMPTY = {
  institution_name: "",
  library_name: "",
  library_email: "",
  library_address: "",
  loan_limit_days: "14",
  loan_limit_count: "3",
  fine_per_day: "0",
  max_upload_mb: "50",
  due_reminder_days: "2",
  email_notifications: "0",
  qr_signature_enabled: "1",
};

export default function AdminSettings() {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    api.get("/admin/settings")
      .then(({ data }) => {
        const values = { ...EMPTY };
        for (const item of data.items || []) {
          if (item.key in values) values[item.key] = item.value ?? "";
        }
        setForm(values);
      })
      .catch((requestError) => setError(requestError.response?.data?.detail || "Pengaturan sistem tidak dapat dimuat.")
      )
      .finally(() => setLoading(false));
  }, []);

  const setField = (field) => (event) => {
    const value = event.target.type === "checkbox" ? (event.target.checked ? "1" : "0") : event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await Promise.all(
        Object.entries(form).map(([key, value]) =>
          api.put(`/admin/settings/${encodeURIComponent(key)}`, { value: String(value ?? "") })
        )
      );
      setNotice("Pengaturan sistem KALIBRASI FT berhasil disimpan.");
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Pengaturan sistem gagal disimpan.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="font-body text-body-md text-on-surface-variant">Memuat pengaturan sistem...</p>;

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Pengaturan Sistem</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Konfigurasi identitas institusi, aturan operasional peminjaman, notifikasi, dan unggahan berkas.
        </p>
      </div>

      {error && <p role="alert" className="rounded-card bg-danger-container p-4 text-on-danger-container">{error}</p>}
      {notice && <p role="status" className="rounded-card bg-success-container p-4 text-on-success-container">{notice}</p>}

      <form onSubmit={save} className="flex flex-col gap-6">
        <section className="flex flex-col gap-5 rounded-card border border-outline bg-surface p-6">
          <h2 className="font-headline text-title-lg">Identitas Institusi &amp; Perpustakaan</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Nama Institusi</span>
              <input value={form.institution_name} onChange={setField("institution_name")} className="field" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Nama Perpustakaan</span>
              <input value={form.library_name} onChange={setField("library_name")} className="field" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Email Resmi Perpustakaan</span>
              <input type="email" value={form.library_email} onChange={setField("library_email")} className="field" />
            </label>
            <label className="flex flex-col gap-1.5 md:col-span-2">
              <span className="font-label text-label-md">Alamat Layanan</span>
              <input value={form.library_address} onChange={setField("library_address")} className="field" />
            </label>
          </div>
        </section>

        <section className="flex flex-col gap-5 rounded-card border border-outline bg-surface p-6">
          <h2 className="font-headline text-title-lg">Aturan Operasional &amp; Peminjaman</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Durasi Pinjam Standar (Hari)</span>
              <input type="number" min="1" value={form.loan_limit_days} onChange={setField("loan_limit_days")} className="field tabular-nums" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Maksimal Buku per Mahasiswa</span>
              <input type="number" min="1" value={form.loan_limit_count} onChange={setField("loan_limit_count")} className="field tabular-nums" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Denda Keterlambatan (Rp/Hari)</span>
              <input type="number" min="0" value={form.fine_per_day} onChange={setField("fine_per_day")} className="field tabular-nums" />
            </label>
          </div>
        </section>

        <section className="flex flex-col gap-5 rounded-card border border-outline bg-surface p-6">
          <h2 className="font-headline text-title-lg">Notifikasi &amp; Konfigurasi Berkas</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Batas Ukuran Unggahan PDF (MB)</span>
              <input type="number" min="1" value={form.max_upload_mb} onChange={setField("max_upload_mb")} className="field tabular-nums" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Pengingat Jatuh Tempo (Hari Sebelum)</span>
              <input type="number" min="0" value={form.due_reminder_days} onChange={setField("due_reminder_days")} className="field tabular-nums" />
            </label>
          </div>
          <div className="flex flex-col gap-2.5">
            <label className="flex items-center gap-3">
              <input type="checkbox" checked={form.email_notifications === "1"} onChange={setField("email_notifications")} />
              <span className="font-body text-body-md">Aktifkan notifikasi email otomatis untuk layanan yang didukung</span>
            </label>
            <label className="flex items-center gap-3">
              <input type="checkbox" checked={form.qr_signature_enabled === "1"} onChange={setField("qr_signature_enabled")} />
              <span className="font-body text-body-md">Aktifkan tanda tangan QR Code pada Surat Bebas Pustaka digital</span>
            </label>
          </div>
        </section>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" /> {saving ? "Menyimpan..." : "Simpan Pengaturan"}
          </Button>
        </div>
      </form>
    </div>
  );
}
