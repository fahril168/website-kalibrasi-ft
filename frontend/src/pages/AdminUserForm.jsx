import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, KeyRound, Save } from "lucide-react";
import { api } from "../api";
import { Button, ConfirmDialog } from "../components/ui";

const EMPTY_FORM = {
  name: "",
  email: "",
  student_number: "",
  role_id: "",
  study_program_id: "",
  is_active: true,
  password: "",
};

export default function AdminUserForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const [form, setForm] = useState(EMPTY_FORM);
  const [roles, setRoles] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get("/admin/roles"),
      api.get("/admin/study-programs"),
      editing ? api.get(`/admin/users/${id}`) : Promise.resolve(null),
    ])
      .then(([rolesResult, programsResult, userResult]) => {
        setRoles(rolesResult.data.items || []);
        setPrograms(programsResult.data.items || []);
        if (userResult) {
          const selected = userResult.data;
          setForm({
            name: selected.name || "",
            email: selected.email || "",
            student_number: selected.student_number || "",
            role_id: selected.role_id ? String(selected.role_id) : "",
            study_program_id: selected.study_program_id ? String(selected.study_program_id) : "",
            is_active: Boolean(selected.is_active),
            password: "",
          });
        }
      })
      .catch((requestError) => {
        setError(requestError.response?.data?.detail || requestError.message || "Data pengguna tidak dapat dimuat.");
      })
      .finally(() => setLoading(false));
  }, [editing, id]);

  const setField = (field) => (event) => {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event) => {
    event.preventEvent?.();
    event.preventDefault();
    setError("");
    setNotice("");
    if (!form.name.trim()) return setError("Nama lengkap wajib diisi.");
    if (!form.email.trim()) return setError("Alamat email wajib diisi.");
    if (!form.role_id) return setError("Peran pengguna wajib dipilih.");
    if (!editing && !form.password) return setError("Kata sandi wajib diisi untuk pengguna baru.");

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role_id: Number(form.role_id),
        student_number: form.student_number.trim() || null,
        study_program_id: form.study_program_id ? Number(form.study_program_id) : null,
        is_active: form.is_active,
      };
      if (editing) {
        await api.patch(`/admin/users/${id}`, payload);
        setNotice("Data pengguna berhasil diperbarui.");
      } else {
        await api.post("/admin/users", { ...payload, password: form.password });
        setNotice("Pengguna berhasil ditambahkan.");
        setForm(EMPTY_FORM);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Data pengguna gagal disimpan.");
    } finally {
      setSaving(false);
    }
  };

  const resetPassword = async () => {
    if (!editing) return;
    if (!form.password) return setError("Isi kata sandi baru sebelum mereset.");
    setResetting(true);
    setConfirmReset(false);
    setError("");
    setNotice("");
    try {
      await api.post(`/admin/users/${id}/reset-password`, { password: form.password });
      setNotice("Kata sandi pengguna berhasil direset.");
      setForm((current) => ({ ...current, password: "" }));
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Kata sandi gagal direset.");
    } finally {
      setResetting(false);
    }
  };

  if (loading) return <p className="font-body text-body-md text-on-surface-variant">Memuat formulir pengguna...</p>;

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Tambah / Edit Pengguna</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Isi atau perbarui identitas akun, peran akses, program studi, dan kredensial pengguna.
          </p>
        </div>
        <Link
          to="/manajemen-pengguna"
          className="inline-flex items-center gap-2 self-start rounded-button border border-outline-strong bg-surface px-4 py-2.5 font-label text-label-md text-on-surface"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar
        </Link>
      </div>

      {error && <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">{error}</p>}
      {notice && <p role="status" className="rounded-card bg-success-container p-4 font-body text-body-sm text-on-success-container">{notice}</p>}

      <form onSubmit={submit} className="flex flex-col gap-6 rounded-card border border-outline bg-surface p-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Nama Lengkap</span>
            <input value={form.name} onChange={setField("name")} required className="field" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">NIM / NIP / NIDN</span>
            <input value={form.student_number} onChange={setField("student_number")} className="field font-mono" />
          </label>
          <label className="flex flex-col gap-1.5 md:col-span-2">
            <span className="font-label text-label-md">Alamat Email Institusi</span>
            <input type="email" value={form.email} onChange={setField("email")} required className="field" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Peran (Role)</span>
            <select value={form.role_id} onChange={setField("role_id")} required className="field">
              <option value="">Pilih peran</option>
              {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Program Studi / Unit</span>
            <select value={form.study_program_id} onChange={setField("study_program_id")} className="field">
              <option value="">Tidak dipilih</option>
              {programs.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
            </select>
            <span className="font-body text-body-xs text-on-surface-variant">Jika NIM diisi, prodi otomatis mengikuti kode prodi (prefix NIM).</span>
          </label>
          <label className="flex items-center gap-2 md:col-span-2">
            <input type="checkbox" checked={form.is_active} onChange={setField("is_active")} />
            <span className="font-label text-label-md">Akun aktif</span>
          </label>
        </div>

        <div className="grid grid-cols-1 items-end gap-5 border-t border-outline pt-5 md:grid-cols-[1fr_auto]">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">
              {editing ? "Kata Sandi Baru (opsional saat edit)" : "Kata Sandi"}
            </span>
            <input
              type="password"
              value={form.password}
              onChange={setField("password")}
              minLength={editing ? undefined : 8}
              placeholder={editing ? "Kosongkan jika tidak mengubah kata sandi" : "Minimal 8 karakter"}
              className="field"
            />
          </label>
          {editing && (
            <Button type="button" variant="outline" onClick={() => {
              if (!form.password) return setError("Isi kata sandi baru sebelum mereset.");
              setConfirmReset(true);
            }} disabled={resetting}>
              <KeyRound className="h-4 w-4" /> {resetting ? "Mereset..." : "Reset Kata Sandi"}
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-outline pt-4">
          <Link to="/manajemen-pengguna">
            <Button type="button" variant="outline">Batal</Button>
          </Link>
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" /> {saving ? "Menyimpan..." : "Simpan Data Pengguna"}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        isOpen={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetPassword}
        title="Reset Kata Sandi"
        message="Apakah Anda yakin ingin mereset kata sandi pengguna ini?"
        confirmLabel="Reset"
        variant="danger"
      />
    </div>
  );
}
