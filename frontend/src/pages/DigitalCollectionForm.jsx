import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileUp, Save } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { Button, Card, Input, Select } from "../components/ui";

const DOCUMENT_TYPES = [
  ["ebook", "E-Book"],
  ["ejournal", "E-Journal"],
  ["artikel", "Artikel ilmiah"],
  ["prosiding", "Prosiding seminar"],
  ["modul", "Modul pembelajaran"],
  ["dokumen_akademik", "Dokumen akademik"],
  ["referensi_penelitian", "Referensi penelitian"],
];
const ACCESS_LEVELS = [
  ["public", "Public — dapat dibaca dan diunduh"],
  ["restricted", "Restricted — hanya warga Fakultas Teknik yang login"],
  ["external", "External — tautan sumber eksternal"],
  ["metadata_only", "Metadata only — tanpa akses berkas"],
];
const errorMessage = (error) => error?.response?.data?.detail || "Koleksi digital gagal disimpan.";
const emptyForm = {
  title: "",
  authors: "",
  publication_year: "",
  document_type: "ebook",
  study_program_id: "",
  keywords: "",
  abstract: "",
  access_level: "public",
  external_url: "",
};

export default function DigitalCollectionForm() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [error, setError] = useState(location.state?.uploadError || "");
  const [saving, setSaving] = useState(false);
  const editing = Boolean(id);
  const collection = useQuery({
    queryKey: ["digital-collection-form", id],
    queryFn: async () => (await api.get(`/digital-collections/${id}`)).data,
    enabled: editing,
  });
  const programs = useQuery({
    queryKey: ["digital-study-programs"],
    queryFn: async () => (await api.get("/study-programs")).data,
  });

  useEffect(() => {
    if (!collection.data) return;
    const item = collection.data;
    setForm({
      title: item.title || "",
      authors: item.authors || "",
      publication_year: item.publication_year ? String(item.publication_year) : "",
      document_type: item.document_type || "ebook",
      study_program_id: item.study_program_id ? String(item.study_program_id) : "",
      keywords: item.keywords || "",
      abstract: item.abstract || "",
      access_level: item.access_level || "public",
      external_url: item.external_url || "",
    });
  }, [collection.data]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    if (event.target.name === "access_level" && event.target.value === "external") {
      setFile(null);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (file && (file.type !== "application/pdf" || file.size > 50 * 1024 * 1024)) {
      setError("Pilih PDF valid dengan ukuran maksimal 50 MB.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        authors: form.authors.trim() || null,
        publication_year: form.publication_year ? Number(form.publication_year) : null,
        study_program_id: form.study_program_id ? Number(form.study_program_id) : null,
        keywords: form.keywords.trim() || null,
        abstract: form.abstract.trim() || null,
        external_url: form.access_level === "external" ? form.external_url.trim() : null,
      };
      const response = editing
        ? await api.put(`/digital-collections/${id}`, payload)
        : await api.post("/digital-collections", payload);
      const saved = response.data;
      if (file) {
        const fileData = new FormData();
        fileData.append("file", file);
        try {
          await api.post(`/digital-collections/${saved.id}/file`, fileData);
        } catch (uploadError) {
          const message = `Metadata tersimpan, tetapi PDF gagal diunggah: ${errorMessage(uploadError)}`;
          setError(message);
          if (!editing) navigate(`/manajemen-koleksi-digital/${saved.id}/edit`, {
            replace: true,
            state: { uploadError: message },
          });
          return;
        }
      }
      await queryClient.invalidateQueries({ queryKey: ["manage-digital-collections"] });
      await queryClient.invalidateQueries({ queryKey: ["digital-collections"] });
      await queryClient.invalidateQueries({ queryKey: ["digital-collection-detail", String(saved.id)] });
      navigate("/manajemen-koleksi-digital", { state: { saved: true } });
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  if (editing && collection.isLoading) {
    return <p className="font-body text-body-md text-on-surface-variant">Memuat data koleksi...</p>;
  }
  if (editing && collection.isError) {
    return <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">{errorMessage(collection.error)}</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="font-body text-body-sm text-on-surface-variant">
          <Link to="/manajemen-koleksi-digital" className="hover:text-primary">Koleksi Digital</Link> / {editing ? "Edit Koleksi" : "Tambah Koleksi Digital"}
        </p>
        <h1 className="mt-2 font-headline text-headline-lg text-on-surface">
          {editing ? "Edit Koleksi Digital" : "Tambah Koleksi Digital"}
        </h1>
        <p className="mt-1 font-body text-body-md text-on-surface-variant">
          Lengkapi metadata dokumen dan atur hak akses sebelum menerbitkannya.
        </p>
      </div>
      {error && <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">{error}</p>}
      {programs.isError && <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">Daftar program studi gagal dimuat.</p>}
      <form onSubmit={submit} className="grid items-start gap-5 xl:grid-cols-[1.4fr_0.8fr]">
        <Card className="flex flex-col gap-4">
          <Input label="Judul Koleksi Digital *" name="title" value={form.title} onChange={updateField} maxLength={255} required />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Penulis / Lembaga" name="authors" value={form.authors} onChange={updateField} maxLength={255} />
            <Input label="Tahun Terbit" name="publication_year" type="number" min="0" max="9999" value={form.publication_year} onChange={updateField} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Jenis Dokumen *" name="document_type" value={form.document_type} onChange={updateField} required>
              {DOCUMENT_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
            <Select label="Program Studi" name="study_program_id" value={form.study_program_id} onChange={updateField}>
              <option value="">Semua Program Studi</option>
              {programs.data?.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
            </Select>
          </div>
          <Input label="Kata Kunci (pisahkan dengan koma)" name="keywords" value={form.keywords} onChange={updateField} maxLength={500} />
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Abstrak / Deskripsi</span>
            <textarea name="abstract" value={form.abstract} onChange={updateField} rows={8} className="field resize-y" />
          </label>
        </Card>
        <Card className="flex flex-col gap-4">
          <h2 className="font-headline text-title-lg text-on-surface">Berkas &amp; Pengaturan Akses</h2>
          {form.access_level !== "external" && (
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed border-outline-strong bg-surface-subtle p-6 text-center hover:border-primary">
              <FileUp className="h-7 w-7 text-primary" />
              <span className="font-label text-label-md text-on-surface">Unggah Dokumen PDF</span>
              <span className="font-body text-body-sm text-on-surface-variant">Maksimal 50 MB</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                onChange={(event) => setFile(event.target.files?.[0] || null)}
              />
            </label>
          )}
          {file && <p className="font-body text-body-sm text-on-surface">{file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB</p>}
          {!file && collection.data?.has_file && (
            <p className="font-body text-body-sm text-on-surface-variant">
              Berkas tersimpan: {collection.data.original_filename}
            </p>
          )}
          <Select label="Pengaturan Akses *" name="access_level" value={form.access_level} onChange={updateField}>
            {ACCESS_LEVELS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          {form.access_level === "external" && (
            <Input label="Tautan Sumber HTTPS *" name="external_url" type="url" value={form.external_url} onChange={updateField} placeholder="https://..." required />
          )}
          <div className="mt-2 flex flex-col gap-2">
            <Button type="submit" disabled={saving || !form.title.trim()}>
              <Save className="h-4 w-4" /> {saving ? "Menyimpan..." : "Simpan Koleksi Digital"}
            </Button>
            <Link to="/manajemen-koleksi-digital" className="rounded-button border border-outline-strong px-4 py-2.5 text-center font-label text-label-lg text-primary hover:bg-surface-subtle">
              Batal
            </Link>
          </div>
        </Card>
      </form>
    </div>
  );
}
