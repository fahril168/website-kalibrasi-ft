import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, UserPlus } from "lucide-react";
import { api } from "../api";
import { Button, Card, ConfirmDialog } from "../components/ui";

const roleLabel = (role) => ({
  mahasiswa: "Mahasiswa",
  pustakawan: "Pustakawan",
  pimpinan: "Pimpinan",
  admin: "Administrator",
}[role] || role);

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(date);
};

export default function AdminUsers() {
  const [items, setItems] = useState([]);
  const [roles, setRoles] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [query, setQuery] = useState("");
  const [roleId, setRoleId] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState(null);

  const load = async (targetPage = page) => {
    setError("");
    try {
      const params = { page: targetPage, limit: 20 };
      if (query.trim()) params.q = query.trim();
      if (roleId) params.role_id = roleId;
      if (status) params.status = status;
      const [usersResponse, rolesResponse] = await Promise.all([
        api.get("/admin/users", { params }),
        roles.length ? Promise.resolve({ data: { items: roles } }) : api.get("/admin/roles"),
      ]);
      setItems(usersResponse.data.items || []);
      setTotal(usersResponse.data.total || 0);
      setPages(usersResponse.data.pages || 1);
      setPage(usersResponse.data.page || targetPage);
      if (!roles.length) setRoles(rolesResponse.data.items || []);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Pengguna tidak dapat dimuat.");
    }
  };

  useEffect(() => { load(1); }, []);

  const applyFilters = (event) => {
    event.preventDefault();
    load(1);
  };

  const toggle = (user) => {
    setConfirm({
      title: user.is_active ? "Nonaktifkan Pengguna" : "Aktifkan Pengguna",
      message: `${user.is_active ? "Nonaktifkan" : "Aktifkan"} pengguna ${user.name}?`,
      confirmLabel: user.is_active ? "Nonaktifkan" : "Aktifkan",
      variant: user.is_active ? "danger" : "primary",
      onConfirm: async () => {
        setError("");
        setNotice("");
        try {
          await api.patch(`/admin/users/${user.id}`, { is_active: !user.is_active });
          setNotice(`Pengguna ${user.name} berhasil ${user.is_active ? "dinonaktifkan" : "diaktifkan"}.`);
          await load(page);
        } catch (requestError) {
          setError(requestError.response?.data?.detail || "Status pengguna gagal diperbarui.");
        } finally {
          setConfirm(null);
        }
      },
    });
  };

  const filteredCountLabel = useMemo(
    () => `${total} pengguna`,
    [total]
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Manajemen Pengguna</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Kelola akun mahasiswa, pustakawan, pimpinan fakultas, dan administrator sistem.
          </p>
        </div>
        <Link
          to="/tambah-edit-pengguna"
          className="inline-flex items-center gap-2 self-start rounded-button bg-primary px-4 py-2.5 font-label text-label-md text-on-primary"
        >
          <UserPlus className="h-4 w-4" /> Tambah Pengguna
        </Link>
      </div>

      {error && <p role="alert" className="rounded-card bg-danger-container p-4 text-on-danger-container">{error}</p>}
      {notice && <p role="status" className="rounded-card bg-success-container p-4 text-on-success-container">{notice}</p>}

      <form onSubmit={applyFilters} className="flex flex-col items-stretch justify-between gap-3 rounded-card border border-outline bg-surface p-4 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama, email, atau NIM/NIP..."
            className="field w-full pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <select value={roleId} onChange={(event) => setRoleId(event.target.value)} aria-label="Filter Peran" className="field">
            <option value="">Semua Peran</option>
            {roles.map((role) => <option key={role.id} value={role.id}>{roleLabel(role.name)}</option>)}
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter Status" className="field">
            <option value="">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
          <Button type="submit" variant="outline">Cari</Button>
        </div>
      </form>

      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-outline px-5 py-3">
          <span className="font-body text-body-sm text-on-surface-variant">{filteredCountLabel}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-outline bg-surface-subtle">
              <tr>
                <th className="px-5 py-3.5 font-label text-label-md">Nama</th>
                <th className="px-5 py-3.5 font-label text-label-md">Email</th>
                <th className="px-5 py-3.5 font-label text-label-md">Peran</th>
                <th className="px-5 py-3.5 font-label text-label-md">Program Studi</th>
                <th className="px-5 py-3.5 font-label text-label-md">Status</th>
                <th className="px-5 py-3.5 font-label text-label-md">Terdaftar</th>
                <th className="px-5 py-3.5 text-right font-label text-label-md">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {items.map((user) => (
                <tr key={user.id} className="hover:bg-surface-subtle">
                  <td className="px-5 py-3.5 font-body text-body-sm font-medium">
                    {user.name}<br /><span className="font-mono text-on-surface-variant">{user.student_number || "-"}</span>
                  </td>
                  <td className="px-5 py-3.5 font-body text-body-sm">{user.email}</td>
                  <td className="px-5 py-3.5"><span className="rounded-full bg-secondary-container px-2.5 py-1 font-label text-label-sm text-on-secondary-container">{roleLabel(user.role)}</span></td>
                  <td className="px-5 py-3.5 font-body text-body-sm text-on-surface-variant">{user.study_program || "-"}</td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 font-label text-label-sm ${user.is_active ? "bg-success-container text-on-success-container" : "bg-danger-container text-on-danger-container"}`}>
                      {user.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-body text-body-sm text-on-surface-variant tabular-nums">{formatDate(user.created_at)}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <Link to={`/tambah-edit-pengguna/${user.id}`} className="mr-2 rounded-button border border-outline-strong px-2.5 py-1.5 font-label text-label-sm text-primary">Edit</Link>
                    <button type="button" onClick={() => toggle(user)} className={`rounded-button border border-outline-strong px-2.5 py-1.5 font-label text-label-sm ${user.is_active ? "text-danger" : "text-primary"}`}>
                      {user.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan="7" className="px-5 py-8 text-center font-body text-body-sm text-on-surface-variant">Tidak ada pengguna yang cocok.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-end gap-2 border-t border-outline p-4">
            <button type="button" disabled={page <= 1} onClick={() => load(page - 1)} className="rounded-button border border-outline px-3 py-2 disabled:opacity-50">Sebelumnya</button>
            <span className="font-body text-body-sm">{page} / {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => load(page + 1)} className="rounded-button border border-outline px-3 py-2 disabled:opacity-50">Berikutnya</button>
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={confirm?.onConfirm}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.confirmLabel}
        variant={confirm?.variant || "danger"}
      />
    </div>
  );
}
