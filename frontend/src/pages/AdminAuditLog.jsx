import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { api } from "../api";
import { Card } from "../components/ui";

const MODULE_LABELS = {
  auth: "Otentikasi",
  roles: "Role & Permission",
  role_permissions: "Role & Permission",
  loans: "Sirkulasi",
  loan_items: "Sirkulasi",
  settings: "Pengaturan Sistem",
  users: "Manajemen Pengguna",
};

const moduleLabel = (entityType) => {
  const normalized = (entityType || "").toLowerCase();
  return MODULE_LABELS[normalized] || entityType || "Lainnya";
};

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const detailText = (item) => {
  if (!item.detail) return `ID log ${item.id}. Modul ${moduleLabel(item.entity_type)} aktivitas ${item.action}.`;
  if (typeof item.detail === "string") return item.detail;
  return JSON.stringify(item.detail);
};

export default function AdminAuditLog() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [module, setModule] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get("/admin/audit")
      .then(({ data }) => setItems(data.items || []))
      .catch((requestError) => setError(requestError.response?.data?.detail || "Audit log tidak dapat dimuat."));
  }, []);

  const filtered = useMemo(() => items.filter((item) => {
    const itemModule = moduleLabel(item.entity_type);
    const haystack = [
      item.actor_name,
      itemModule,
      item.action,
      item.ip_address,
      item.entity_id,
    ].filter(Boolean).join(" ").toLowerCase();
    return (!module || itemModule === module) && haystack.includes(query.trim().toLowerCase());
  }), [items, module, query]);

  if (error) {
    return <p role="alert" className="rounded-card bg-danger-container p-5 text-on-danger-container">{error}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Audit Log</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Rekam jejak aktivitas pengguna, perubahan konfigurasi, alamat IP, dan status eksekusi modul.
        </p>
      </div>

      <Card className="flex flex-col gap-3 p-4 lg:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari pengguna, aktivitas, modul, atau alamat IP..."
            className="field w-full pl-10"
          />
        </div>
        <select
          aria-label="Filter Modul"
          value={module}
          onChange={(event) => setModule(event.target.value)}
          className="field lg:w-64"
        >
          <option value="">Semua Modul</option>
          <option value="Otentikasi">Otentikasi</option>
          <option value="Role & Permission">Role &amp; Permission</option>
          <option value="Sirkulasi">Sirkulasi</option>
          <option value="Pengaturan Sistem">Pengaturan Sistem</option>
          <option value="Manajemen Pengguna">Manajemen Pengguna</option>
        </select>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-outline bg-surface-subtle">
              <tr>
                <th className="px-5 py-3.5 font-label text-label-md">Waktu</th>
                <th className="px-5 py-3.5 font-label text-label-md">Pengguna</th>
                <th className="px-5 py-3.5 font-label text-label-md">Modul</th>
                <th className="px-5 py-3.5 font-label text-label-md">Aktivitas</th>
                <th className="px-5 py-3.5 font-label text-label-md">IP</th>
                <th className="px-5 py-3.5 font-label text-label-md">Status</th>
                <th className="px-5 py-3.5 text-right font-label text-label-md">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-surface-subtle">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-mono-md text-on-surface-variant">{formatDate(item.created_at)}</td>
                  <td className="px-5 py-3.5 font-body text-body-sm font-medium text-on-surface">{item.actor_name || "Tidak Dikenal"}</td>
                  <td className="px-5 py-3.5 font-body text-body-sm">{moduleLabel(item.entity_type)}</td>
                  <td className="px-5 py-3.5 font-body text-body-sm">{item.action}</td>
                  <td className="px-5 py-3.5 font-mono text-body-sm text-on-surface-variant">{item.ip_address || "-"}</td>
                  <td className="px-5 py-3.5"><span className="rounded-full bg-success-container px-2.5 py-1 font-label text-label-sm text-on-success-container">Berhasil</span></td>
                  <td className="px-5 py-3.5 text-right">
                    <button type="button" onClick={() => setSelected(item)} className="font-label text-label-sm text-primary hover:underline">Lihat</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="7" className="px-5 py-8 text-center font-body text-body-sm text-on-surface-variant">Tidak ada audit log yang cocok.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {selected && (
        <Card className="flex items-start justify-between gap-4 p-5" role="dialog" aria-modal="true" aria-labelledby="audit-detail-title">
          <div>
            <p id="audit-detail-title" className="font-mono text-mono-md text-primary">LOG-{selected.id}</p>
            <p className="mt-1 font-body text-body-md text-on-surface">{detailText(selected)}</p>
          </div>
          <button type="button" onClick={() => setSelected(null)} className="shrink-0 font-label text-label-sm text-on-surface-variant hover:text-on-surface">Tutup</button>
        </Card>
      )}
    </div>
  );
}
