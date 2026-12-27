import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileUp, Save } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { Button, Card, Input, Select } from "../components/ui";

const DOCUMENT_TYPES = [
  ["skripsi", "Skripsi"],
  ["tugas_akhir", "Tugas akhir"],
  ["laporan_penelitian", "Laporan penelitian"],
  ["publikasi_dosen", "Publikasi dosen"],
  ["prosiding", "Prosiding"],
  ["karya_ilmiah_mahasiswa", "Karya ilmiah mahasiswa"],
  ["tesis", "Tesis"],
];
const ACCESS_LEVELS = [
  ["full_access", "Full Access — dapat dibaca dan diunduh"],
  ["restricted", "Restricted — hanya warga Fakultas Teknik yang login"],
  ["abstract_only", "Abstract Only — hanya abstrak yang dapat dilihat"],
  ["metadata_only", "Metadata Only — hanya informasi bibliografi"],
];
const errorMessage = (error) => error?.response?.data?.detail || "Karya ilmiah gagal disimpan.";
const emptyForm = {
  title: "",
  author_name: "",
  student_number: "",
  supervisor_name: "",
  study_program_id: "",
  publication_year: "",
  document_type: "skripsi",
  abstract: "",
  keywords: "",
  access_level: "full_access",
};

export default function RepositoryForm() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [error, setError] = useState(location.state?.uploadError || "");
  const [saving, setSaving] = useState(false);
  const editing = Boolean(id);
  const repository = useQuery({
    queryKey: ["repository-form", id],
    queryFn: async () => (await api.get(`/repositories/${id}`)).data,
    enabled: editing,
  });
  const programs = useQuery({
    queryKey: ["repository-study-programs"],
    queryFn: async () => (await api.get("/study-programs")).data,
  });

  useEffect(() => {
    if (!repository.data) return;
    const item = repository.data;
    setForm({
      title: item.title || "",
      author_name: item.author_name || "",
      student_number: item.student_number || "",
      supervisor_name: item.supervisor_name || "",
      study_program_id: item.study_program_id ? String(item.study_program_id) : "",
      publication_year: item.publication_year ? String(item.publication_year) : "",
      document_type: item.document_type || "skripsi",
      abstract: item.abstract || "",
      keywords: item.keywords || "",
      access_level: item.access_level || "full_access",
    });
  }, [repository.data]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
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
      const metadata = {
        title: form.title.trim(),
        author_name: form.author_name.trim(),
        student_number: form.student_number.trim() || null,
        supervisor_name: form.supervisor_name.trim() || null,
        study_program_id: form.study_program_id ? Number(form.study_program_id) : null,
        publication_year: form.publication_year ? Number(form.publication_year) : null,
        document_type: form.document_type,
        abstract: form.abstract.trim() || null,
        keywords: form.keywords.trim() || null,
      };
      let saved;
      if (editing) {
        saved = (await api.put(`/repositories/${id}`, metadata)).data;
        try {
          await api.patch(`/repositories/${id}/access`, { access_level: form.access_level });
        } catch (accessError) {
          setError(`Metadata tersimpan, tetapi pengaturan akses gagal diperbarui: ${errorMessage(accessError)}`);
          return;
        }
      } else {
        saved = (await api.post("/repositories", {
          ...metadata,
          access_level: form.access_level,
        })).data;
      }
      if (file) {
        const fileData = new FormData();
        fileData.append("file", file);
        try {
          await api.post(`/repositories/${saved.id}/file`, fileData);
        } catch (uploadError) {
          const message = `Metadata tersimpan, tetapi PDF gagal diunggah: ${errorMessage(uploadError)}`;
          setError(message);
          if (!editing) navigate(`/manajemen-repositori/${saved.id}/edit`, {
            replace: true,
            state: { uploadError: message },
          });
          return;
        }
      }
      await queryClient.invalidateQueries({ queryKey: ["manage-repositories"] });
      await queryClient.invalidateQueries({ queryKey: ["repositories"] });
      await queryClient.invalidateQueries({ queryKey: ["repository-detail", String(saved.id)] });
      navigate("/manajemen-repositori");
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  if (editing && repository.isLoading) {
    return <p className="font-body text-body-md text-on-surface-variant">Memuat data karya ilmiah...</p>;
  }
  if (editing && repository.isError) {
    return <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">{errorMessage(repository.error)}</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="font-body text-body-sm text-on-surface-variant">
          <Link to="/manajemen-repositori" className="hover:text-primary">Repositori</Link> / {editing ? "Edit Karya Ilmiah" : "Tambah Karya Ilmiah"}
        </p>
        <h1 className="mt-2 font-headline text-headline-lg text-on-surface">
          {editing ? "Edit Karya Ilmiah" : "Tambah Karya Ilmiah"}
        </h1>
        <p className="mt-1 font-body text-body-md text-on-surface-variant">
          Input metadata karya ilmiah dan pilih tingkat akses naskah PDF.
        </p>
      </div>
      {error && <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">{error}</p>}
      {programs.isError && <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">Daftar program studi gagal dimuat.</p>}
      <form onSubmit={submit} className="grid items-start gap-5 xl:grid-cols-[1.4fr_0.8fr]">
        <Card className="flex flex-col gap-4">
          <Input label="Judul Karya Ilmiah *" name="title" value={form.title} onChange={updateField} maxLength={255} required />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Penulis *" name="author_name" value={form.author_name} onChange={updateField} maxLength={150} required />
            <Input label="NIM / NIP" name="student_number" value={form.student_number} onChange={updateField} maxLength={30} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Dosen Pembimbing" name="supervisor_name" value={form.supervisor_name} onChange={updateField} maxLength={150} />
            <Input label="Tahun Publikasi" name="publication_year" type="number" min="0" max="9999" value={form.publication_year} onChange={updateField} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Program Studi" name="study_program_id" value={form.study_program_id} onChange={updateField}>
              <option value="">Pilih Program Studi</option>
              {programs.data?.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
            </Select>
            <Select label="Jenis Dokumen *" name="document_type" value={form.document_type} onChange={updateField} required>
              {DOCUMENT_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Abstrak</span>
            <textarea name="abstract" value={form.abstract} onChange={updateField} rows={8} className="field resize-y" />
          </label>
          <Input label="Kata Kunci (pisahkan dengan koma)" name="keywords" value={form.keywords} onChange={updateField} maxLength={500} />
        </Card>
        <Card className="flex flex-col gap-4">
          <h2 className="font-headline text-title-lg text-on-surface">Naskah &amp; Publikasi</h2>
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed border-outline-strong bg-surface-subtle p-6 text-center hover:border-primary">
            <FileUp className="h-7 w-7 text-primary" />
            <span className="font-label text-label-md text-on-surface">Unggah Naskah PDF</span>
            <span className="font-body text-body-sm text-on-surface-variant">Maksimal 50 MB</span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
          </label>
          {file && <p className="font-body text-body-sm text-on-surface">{file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB</p>}
          {!file && repository.data?.has_file && (
            <p className="font-body text-body-sm text-on-surface-variant">
              Berkas tersimpan: {repository.data.original_filename}
            </p>
          )}
          <Select label="Pengaturan Akses *" name="access_level" value={form.access_level} onChange={updateField}>
            {ACCESS_LEVELS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <div className="mt-2 flex flex-col gap-2">
            <Button type="submit" disabled={saving || !form.title.trim() || !form.author_name.trim()}>
              <Save className="h-4 w-4" /> {saving ? "Menyimpan..." : "Simpan Karya Ilmiah"}
            </Button>
            <Link to="/manajemen-repositori" className="rounded-button border border-outline-strong px-4 py-2.5 text-center font-label text-label-lg text-primary hover:bg-surface-subtle">
              Batal
            </Link>
          </div>
        </Card>
      </form>
    </div>
  );
}
