import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { api } from "../api";
import { Button, Card } from "../components/ui";

const ROLE_LABELS = {
  mahasiswa: "Mahasiswa",
  pustakawan: "Pustakawan",
  pimpinan: "Pimpinan Fakultas",
  admin: "Administrator Sistem",
};

const PERMISSION_LABELS = {
  "users.manage": ["Manajemen Pengguna", "Kelola"],
  "roles.manage": ["Role & Permission", "Kelola"],
  "study_programs.manage": ["Program Studi", "Kelola"],
  "master_data.manage": ["Master Data", "Kelola"],
  "audit.view": ["Audit Log", "Lihat"],
  "settings.manage": ["Pengaturan Sistem", "Kelola"],
  "dashboard.view": ["Dashboard", "Lihat"],
};

export default function AdminRoles() {
  const [data, setData] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [newRoleOpen, setNewRoleOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setError("");
    try {
      const response = await api.get("/admin/roles");
      setData(response.data);
      setSelectedId((current) => current ?? response.data.items?.[0]?.id ?? null);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Data role dan permission tidak dapat dimuat.");
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!data || selectedId == null) return;
    const role = data.items.find((item) => item.id === selectedId);
    setDraft(role ? [...role.permission_ids] : []);
  }, [data, selectedId]);

  const selectedRole = useMemo(
    () => data?.items.find((item) => item.id === selectedId) || null,
    [data, selectedId]
  );

  const togglePermission = (permissionId) => {
    setDraft((current) => current.includes(permissionId)
      ? current.filter((id) => id !== permissionId)
      : [...current, permissionId]);
  };

  const saveRolePermissions = async () => {
    if (!selectedRole) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api.put(`/admin/roles/${selectedRole.id}/permissions`, { permission_ids: draft });
      setNotice(`Hak akses peran ${ROLE_LABELS[selectedRole.name] || selectedRole.name} berhasil diperbarui.`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Hak akses gagal disimpan.");
    } finally {
      setSaving(false);
    }
  };

  const createRole = async (event) => {
    event.preventDefault();
    if (!newRoleName.trim()) return setError("Nama peran wajib diisi.");
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api.post("/admin/roles", { name: newRoleName.trim() });
      setNewRoleName("");
      setNewRoleOpen(false);
      setNotice("Peran baru berhasil ditambahkan.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Peran baru gagal ditambahkan.");
    } finally {
      setSaving(false);
    }
  };

  if (error && !data) return <p role="alert" className="rounded-card bg-danger-container p-5 text-on-danger-container">{error}</p>;
  if (!data) return <p className="font-body text-body-md text-on-surface-variant">Memuat role dan permission...</p>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Role &amp; Permission</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Atur daftar peran pengguna dan matriks hak akses per modul di KALIBRASI FT.
          </p>
        </div>
        <Button type="button" onClick={() => setNewRoleOpen((open) => !open)} className="self-start">
          <Plus className="h-4 w-4" /> Buat Peran Baru
        </Button>
      </div>

      {newRoleOpen && (
        <form onSubmit={createRole} className="flex flex-col items-end gap-3 rounded-card border border-outline bg-surface p-5 sm:flex-row">
          <label className="flex-1">
            <span className="mb-1 block font-label text-label-md">Nama Peran Baru</span>
            <input
              value={newRoleName}
              onChange={(event) => setNewRoleName(event.target.value)}
              placeholder="Contoh: Asisten Pustakawan"
              className="field w-full"
            />
          </label>
          <Button type="submit" disabled={saving}>
            {saving ? "Menyimpan..." : "Simpan Peran"}
          </Button>
        </form>
      )}

      {error && <p role="alert" className="rounded-card bg-danger-container p-4 text-on-danger-container">{error}</p>}
      {notice && <p role="status" className="rounded-card bg-success-container p-4 text-on-success-container">{notice}</p>}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <Card className="flex flex-col gap-2 p-4 lg:col-span-4">
          <h2 className="px-2 py-1 font-headline text-title-lg">Daftar Peran</h2>
          {data.items.map((role) => {
            const active = role.id === selectedId;
            return (
              <button
                type="button"
                key={role.id}
                onClick={() => { setSelectedId(role.id); setNotice(""); }}
                className={`flex w-full items-center justify-between rounded-button p-3 text-left ${
                  active ? "bg-secondary-container text-on-secondary-container" : "text-on-surface hover:bg-surface-subtle"
                }`}
              >
                <div>
                  <p className="font-label text-label-md">{ROLE_LABELS[role.name] || role.name}</p>
                  <p className={`font-body text-body-sm ${active ? "opacity-80" : "text-on-surface-variant"}`}>
                    {role.user_count} pengguna aktif
                  </p>
                </div>
                <span className={`font-label text-label-sm ${active ? "" : "text-primary"}`}>Edit</span>
              </button>
            );
          })}
        </Card>

        {selectedRole && (
          <Card className="overflow-hidden p-0 lg:col-span-8">
            <div className="flex items-center justify-between gap-4 border-b border-outline p-5">
              <div>
                <h2 className="font-headline text-title-lg">Matriks Hak Akses: {ROLE_LABELS[selectedRole.name] || selectedRole.name}</h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Permission yang tersedia pada endpoint sistem saat ini.
                </p>
              </div>
              <Button type="button" onClick={saveRolePermissions} disabled={saving} className="shrink-0">
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-outline bg-surface-subtle">
                  <tr>
                    <th className="px-5 py-3 font-label text-label-md">Modul Sistem</th>
                    <th className="px-5 py-3 font-label text-label-md">Permission</th>
                    <th className="px-5 py-3 text-center font-label text-label-md">Diberikan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {data.permissions.map((permission) => {
                    const [moduleLabel, actionLabel] = PERMISSION_LABELS[permission.code] || [permission.code, "Akses"];
                    return (
                      <tr key={permission.id} className="hover:bg-surface-subtle">
                        <td className="px-5 py-3.5 font-body text-body-sm font-medium">{moduleLabel}</td>
                        <td className="px-5 py-3.5">
                          <span className="font-mono text-mono-md text-on-surface-variant">{permission.code}</span>
                          <span className="ml-2 text-on-surface-variant">· {actionLabel}</span>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <input
                            type="checkbox"
                            checked={draft.includes(permission.id)}
                            onChange={() => togglePermission(permission.id)}
                            aria-label={`${moduleLabel}: ${permission.code}`}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
