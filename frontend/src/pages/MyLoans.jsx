import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import { api } from "../api";
import { Card } from "../components/ui";

const STATUS_LABELS = {
  Pending: "Menunggu",
  Approved: "Disetujui",
  Rejected: "Ditolak",
  "Ready for Pickup": "Siap Diambil",
  Borrowed: "Sedang Dipinjam",
  Returned: "Selesai",
  Overdue: "Terlambat",
  Cancelled: "Dibatalkan",
};

const STATUS_BADGES = {
  Pending: "bg-secondary-container text-on-secondary-container",
  Approved: "bg-accent-container text-on-accent-container",
  Rejected: "bg-danger-container text-on-danger-container",
  "Ready for Pickup": "bg-primary-container text-on-primary-container",
  Borrowed: "bg-warning-container text-on-warning-container",
  Returned: "bg-success-container text-on-success-container",
  Overdue: "bg-danger-container text-on-danger-container",
  Cancelled: "bg-surface-subtle text-on-surface",
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const tabKey = (status) => {
  if (["Pending"].includes(status)) return "Menunggu";
  if (["Approved", "Ready for Pickup"].includes(status)) return "Disetujui";
  if (["Borrowed", "Overdue"].includes(status)) return "Dipinjam";
  if (["Returned", "Rejected", "Cancelled"].includes(status)) return "Selesai";
  return "Lainnya";
};

export default function MyLoans() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("Semua");
  const [query, setQuery] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    api.get("/loans/my")
      .then(({ data }) => setLoans(data.items || []))
      .catch((requestError) => setError(requestError.response?.data?.detail || "Gagal memuat peminjaman"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const counts = useMemo(() => ({
    Semua: loans.length,
    Menunggu: loans.filter((loan) => tabKey(loan.status) === "Menunggu").length,
    Disetujui: loans.filter((loan) => tabKey(loan.status) === "Disetujui").length,
    Dipinjam: loans.filter((loan) => tabKey(loan.status) === "Dipinjam").length,
    Selesai: loans.filter((loan) => tabKey(loan.status) === "Selesai").length,
  }), [loans]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return loans.filter((loan) => {
      const tabMatches = activeTab === "Semua" || tabKey(loan.status) === activeTab;
      const titleText = (loan.items || []).map((item) => item.book_title || "").join(" ").toLowerCase();
      const searchMatches = !normalizedQuery ||
        `TRX-${loan.id}`.toLowerCase().includes(normalizedQuery) ||
        titleText.includes(normalizedQuery);
      return tabMatches && searchMatches;
    });
  }, [activeTab, loans, query]);

  if (loading) return <p className="font-body text-body-md text-on-surface-variant">Memuat peminjaman...</p>;
  if (error) return <Card><p role="alert" className="text-danger font-body text-body-md">{error}</p></Card>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Peminjaman Saya</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Kelola buku yang sedang dipinjam, permohonan menunggu, dan status pengembalian.
          </p>
        </div>
        <Link to="/cari-referensi" className="inline-flex items-center gap-2 self-start rounded-button bg-primary px-4 py-2.5 font-label text-label-lg text-on-primary">
          <Plus className="h-4 w-4" /> Pinjam Buku Baru
        </Link>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col justify-between gap-3 border-b border-outline px-5 pt-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2 pb-3 lg:pb-0" role="tablist">
            {["Semua", "Menunggu", "Disetujui", "Dipinjam", "Selesai"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-button px-3.5 py-2 font-label text-label-md ${
                  activeTab === tab
                    ? "bg-secondary-container text-on-secondary-container"
                    : "text-on-surface-variant hover:bg-surface-subtle"
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            ))}
          </div>
          <div className="relative w-full pb-3 lg:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari transaksi atau judul..."
              className="field w-full pl-9"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-outline bg-surface-subtle">
              <tr>
                <th className="px-5 py-3 font-label text-label-md">No. Transaksi</th>
                <th className="px-5 py-3 font-label text-label-md">Judul Buku</th>
                <th className="px-5 py-3 font-label text-label-md">Tgl Pinjam</th>
                <th className="px-5 py-3 font-label text-label-md">Batas Kembali</th>
                <th className="px-5 py-3 font-label text-label-md">Status</th>
                <th className="px-5 py-3 text-right font-label text-label-md">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {filtered.map((loan) => (
                <tr key={loan.id} className="hover:bg-surface-subtle">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-mono-md tabular-nums">TRX-{String(loan.id).padStart(4, "0")}</td>
                  <td className="px-5 py-3.5 font-body text-body-md font-medium">
                    {(loan.items || []).map((item) => item.book_title).filter(Boolean).join(", ") || "Eksemplar belum tersedia"}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-body text-body-sm text-on-surface-variant tabular-nums">{formatDate(loan.borrowed_at || loan.requested_at)}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-body text-body-sm tabular-nums">{loan.due_date ? formatDate(loan.due_date) : "—"}</td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 font-label text-label-sm ${STATUS_BADGES[loan.status] || "bg-surface-subtle text-on-surface"}`}>
                      {STATUS_LABELS[loan.status] || loan.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link to={`/peminjaman-saya/${loan.id}`} className="font-label text-label-md text-primary hover:underline">Detail</Link>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-5 py-10 text-center font-body text-body-sm text-on-surface-variant">
                    Tidak ada peminjaman pada filter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
