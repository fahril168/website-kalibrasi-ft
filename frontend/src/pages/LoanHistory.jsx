import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { api } from "../api";
import { Card } from "../components/ui";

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

const isHistoryStatus = (status) =>
  ["Returned", "Rejected", "Cancelled"].includes(status);

const historyStatus = (loan) => {
  if (loan.status !== "Returned") return loan.status === "Rejected" ? "Ditolak" : "Dibatalkan";
  if (!loan.due_date || !loan.returned_at) return "Selesai";
  const due = new Date(loan.due_date);
  const returned = new Date(loan.returned_at);
  if (Number.isNaN(due.getTime()) || Number.isNaN(returned.getTime())) return "Selesai";
  return returned <= due ? "Tepat Waktu" : "Terlambat";
};

const statusBadge = (status) => {
  if (status === "Tepat Waktu" || status === "Selesai") {
    return "bg-success-container text-on-success-container";
  }
  if (status === "Terlambat") {
    return "bg-warning-container text-on-warning-container";
  }
  return "bg-surface-subtle text-on-surface";
};

export default function LoanHistory() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    api.get("/loans/my")
      .then(({ data }) => setLoans((data.items || []).filter((loan) => isHistoryStatus(loan.status))))
      .catch((requestError) => setError(requestError.response?.data?.detail || "Gagal memuat riwayat peminjaman"))
      .finally(() => setLoading(false));
  }, []);

  const historyRows = useMemo(() =>
    loans.map((loan) => ({
      ...loan,
      historyStatus: historyStatus(loan),
      titles: (loan.items || []).map((item) => item.book_title).filter(Boolean).join(", "),
    })),
  [loans]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return historyRows.filter((loan) => {
      const queryMatches = !normalizedQuery ||
        `TRX-${String(loan.id).padStart(4, "0")}`.toLowerCase().includes(normalizedQuery) ||
        loan.titles.toLowerCase().includes(normalizedQuery);
      const statusMatches = !statusFilter || loan.historyStatus === statusFilter;
      return queryMatches && statusMatches;
    });
  }, [historyRows, query, statusFilter]);

  const returned = historyRows.filter((loan) => loan.status === "Returned");
  const onTime = returned.filter((loan) => loan.historyStatus === "Tepat Waktu").length;
  const late = returned.filter((loan) => loan.historyStatus === "Terlambat").length;

  if (loading) return <p className="font-body text-body-md text-on-surface-variant">Memuat riwayat peminjaman...</p>;
  if (error) return <Card><p role="alert" className="text-danger font-body text-body-md">{error}</p></Card>;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Riwayat Peminjaman</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Rekam jejak transaksi peminjaman dan pengembalian buku Anda.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <span className="font-label text-label-md text-on-surface-variant">Total Riwayat</span>
          <p className="mt-1 font-headline text-headline-lg tabular-nums text-on-surface">{historyRows.length} Transaksi</p>
        </Card>
        <Card className="p-5">
          <span className="font-label text-label-md text-on-surface-variant">Kembali Tepat Waktu</span>
          <p className="mt-1 font-headline text-headline-lg tabular-nums text-success">{onTime} Transaksi</p>
        </Card>
        <Card className="p-5">
          <span className="font-label text-label-md text-on-surface-variant">Riwayat Terlambat</span>
          <p className="mt-1 font-headline text-headline-lg tabular-nums text-on-surface">{late} Kali</p>
        </Card>
      </section>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col items-stretch justify-between gap-3 border-b border-outline p-4 sm:flex-row sm:items-center">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari judul buku atau no. transaksi..."
              className="field w-full pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter Status"
            className="field sm:w-56"
          >
            <option value="">Semua Status</option>
            <option value="Tepat Waktu">Tepat Waktu</option>
            <option value="Terlambat">Terlambat</option>
            <option value="Selesai">Selesai</option>
            <option value="Ditolak">Ditolak</option>
            <option value="Dibatalkan">Dibatalkan</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-outline bg-surface-subtle">
                <th className="px-5 py-3 font-label text-label-md">No. Transaksi</th>
                <th className="px-5 py-3 font-label text-label-md">Judul Buku</th>
                <th className="px-5 py-3 font-label text-label-md">Tgl Pinjam</th>
                <th className="px-5 py-3 font-label text-label-md">Tgl Kembali</th>
                <th className="px-5 py-3 font-label text-label-md">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {filtered.map((loan) => (
                <tr key={loan.id} className="hover:bg-surface-subtle">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-mono-md tabular-nums">
                    TRX-{String(loan.id).padStart(4, "0")}
                  </td>
                  <td className="px-5 py-3.5 font-body text-body-md font-medium">
                    {loan.titles || "Eksemplar belum tersedia"}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-body text-body-sm text-on-surface-variant tabular-nums">
                    {formatDate(loan.borrowed_at || loan.requested_at)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-body text-body-sm text-on-surface-variant tabular-nums">
                    {formatDate(loan.returned_at)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 font-label text-label-sm ${statusBadge(loan.historyStatus)}`}>
                      {loan.historyStatus}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-5 py-10 text-center font-body text-body-sm text-on-surface-variant">
                    Tidak ada riwayat yang cocok.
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
