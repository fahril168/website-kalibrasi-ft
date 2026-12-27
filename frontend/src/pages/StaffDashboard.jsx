import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, ChevronRight, FileCheck2, Plus } from "lucide-react";
import { api } from "../api";
import { Card } from "../components/ui";

export default function StaffDashboard() {
  const [summary, setSummary] = useState(null);
  const [clearances, setClearances] = useState([]);
  const [totalCopies, setTotalCopies] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/dashboard/summary"),
      api.get("/clearances"),
      api.get("/book-copies", { params: { page: 1, limit: 1 } }),
    ])
      .then(([summaryResult, clearancesResult, copiesResult]) => {
        setSummary(summaryResult.data);
        setClearances(clearancesResult.data.items || []);
        setTotalCopies(copiesResult.data.total || 0);
      })
      .catch((requestError) => {
        setError(requestError.response?.data?.detail || "Dashboard pustakawan tidak dapat dimuat.");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Memuat dashboard pustakawan…</p>;
  if (error) return <p role="alert" className="rounded-card bg-danger-container p-5 text-on-danger-container">{error}</p>;

  const pendingClearances = clearances.filter((item) =>
    ["Submitted", "Under Verification", "Revision Required"].includes(item.status)
  ).length;
  const approvedClearances = clearances.filter((item) => item.status === "Approved").length;
  const metrics = [
    { label: "Judul Buku", value: summary?.books ?? 0, icon: BookOpen },
    { label: "Eksemplar Tercatat", value: totalCopies, icon: BookOpen },
    { label: "Pengajuan Bebas Pustaka Menunggu", value: pendingClearances, icon: FileCheck2 },
    { label: "Siap Diterbitkan", value: approvedClearances, icon: FileCheck2 },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Dashboard Pustakawan</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Ringkasan koleksi dan layanan bebas pustaka yang tersedia pada versi ini.
          </p>
        </div>
        <Link to="/manajemen-buku/tambah" className="inline-flex items-center gap-2 self-start rounded-button bg-primary px-4 py-2.5 font-label text-label-md text-on-primary">
          <Plus className="h-4 w-4" /> Tambah Buku
        </Link>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="flex flex-col gap-2 p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-label text-label-md text-on-surface-variant">{label}</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-button bg-secondary-container text-on-secondary-container">
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="font-headline text-headline-md tabular-nums text-on-surface">{value}</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-title-lg text-on-surface">Layanan Bebas Pustaka</h2>
            <p className="mt-1 font-body text-body-sm text-on-surface-variant">
              Periksa pengajuan dan lanjutkan penerbitan surat yang sudah disetujui.
            </p>
          </div>
          <Link to="/bebas-pustaka" className="flex items-center justify-between gap-3 rounded-card border border-outline bg-background p-4 hover:border-secondary">
            <span className="font-label text-label-md text-on-surface">Verifikasi Pengajuan · {pendingClearances} menunggu</span>
            <ChevronRight className="h-4 w-4 text-on-surface-variant" />
          </Link>
          <Link to="/penerbitan-surat" className="flex items-center justify-between gap-3 rounded-card border border-outline bg-background p-4 hover:border-secondary">
            <span className="font-label text-label-md text-on-surface">Penerbitan Surat · {approvedClearances} siap diproses</span>
            <ChevronRight className="h-4 w-4 text-on-surface-variant" />
          </Link>
        </Card>
        <Card className="flex flex-col gap-4">
          <h2 className="font-headline text-title-lg text-on-surface">Manajemen Koleksi</h2>
          <Link to="/manajemen-buku" className="flex items-center justify-between gap-3 rounded-card border border-outline bg-background p-4 hover:border-secondary">
            <span className="font-label text-label-md text-on-surface">Buka Manajemen Buku</span>
            <ChevronRight className="h-4 w-4 text-on-surface-variant" />
          </Link>
          <Link to="/manajemen-eksemplar" className="flex items-center justify-between gap-3 rounded-card border border-outline bg-background p-4 hover:border-secondary">
            <span className="font-label text-label-md text-on-surface">Buka Manajemen Eksemplar</span>
            <ChevronRight className="h-4 w-4 text-on-surface-variant" />
          </Link>
        </Card>
      </section>
    </div>
  );
}
