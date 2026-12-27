import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api";
import { Button, Card, EmptyState } from "../components/ui";

const COLORS = ["#8a2b2b", "#d18b32", "#477a66", "#566d9c", "#8c6386", "#7d858d"];

const REQUESTS = {
  executive: [
    ["summary", "/dashboard/summary"],
    ["collections", "/dashboard/collections"],
    ["digital", "/dashboard/digital"],
    ["clearances", "/dashboard/clearances"],
    ["satisfaction", "/dashboard/satisfaction"],
    ["searches", "/dashboard/popular-searches"],
  ],
  collections: [
    ["collections", "/dashboard/collections"],
    ["searches", "/dashboard/popular-searches"],
  ],
  digital: [["digital", "/dashboard/digital"]],
  clearances: [["clearances", "/dashboard/clearances"]],
  satisfaction: [["satisfaction", "/dashboard/satisfaction"]],
};

const CLEARANCE_LABELS = {
  Draft: "Draf",
  Submitted: "Diajukan",
  "Under Verification": "Sedang Diverifikasi",
  "Revision Required": "Perlu Perbaikan",
  Approved: "Disetujui",
  Rejected: "Ditolak",
  Issued: "Terbit",
  Cancelled: "Dibatalkan",
};

const SERVICE_LABELS = {
  clearance: "Bebas Pustaka",
  consultation: "Konsultasi Pustakawan",
  loan: "Peminjaman",
};

function useAnalytics(requests) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const requestKey = requests.map(([key, url]) => `${key}:${url}`).join("|");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all(requests.map(async ([key, url]) => {
      const { data: result } = await api.get(url);
      return [key, result];
    }))
      .then((results) => {
        if (active) setData(Object.fromEntries(results));
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.detail || "Data analitik gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [requestKey, refresh]);

  return { data, loading, error, retry: () => setRefresh((value) => value + 1) };
}

function number(value) {
  return Number.isFinite(Number(value)) ? new Intl.NumberFormat("id-ID").format(Number(value)) : "—";
}

function percentage(value) {
  return value == null ? "Belum ada data" : `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(value)}%`;
}

function PageHeader({ title, description, actions }) {
  return (
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">{title}</h1>
        <p className="mt-1 font-body text-body-md text-on-surface-variant">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

function Metric({ label, value, detail }) {
  return (
    <Card className="flex min-h-32 flex-col gap-2 p-5">
      <p className="font-label text-label-md text-on-surface-variant">{label}</p>
      <p className="font-headline text-headline-md tabular-nums text-on-surface">{value}</p>
      {detail && <p className="font-body text-body-sm text-on-surface-variant">{detail}</p>}
    </Card>
  );
}

function Panel({ title, description, children, className = "" }) {
  return (
    <Card className={`flex min-w-0 flex-col gap-4 p-5 sm:p-6 ${className}`}>
      <div>
        <h2 className="font-headline text-title-lg text-on-surface">{title}</h2>
        {description && <p className="mt-1 font-body text-body-sm text-on-surface-variant">{description}</p>}
      </div>
      {children}
    </Card>
  );
}

function ChartEmpty({ text = "Belum ada data untuk ditampilkan." }) {
  return <div className="flex h-full min-h-48 items-center justify-center"><EmptyState title="Belum ada data" description={text} /></div>;
}

function AnalyticsState({ loading, error, retry, children }) {
  if (loading) return <p role="status" className="font-body text-body-md text-on-surface-variant">Memuat analitik…</p>;
  if (error) {
    return (
      <Card role="alert" className="flex flex-col items-start gap-3">
        <p className="font-body text-body-md text-danger">{error}</p>
        <Button variant="outline" onClick={retry}>Coba Lagi</Button>
      </Card>
    );
  }
  return children;
}

function ExecutiveDashboard() {
  const { data, loading, error, retry } = useAnalytics(REQUESTS.executive);
  if (loading || error) return <AnalyticsState loading={loading} error={error} retry={retry} />;
  const totals = data.collections.totals;
  const satisfaction = data.satisfaction;
  const trend = data.digital.items || [];
  const searches = data.searches.items || [];

  return (
    <AnalyticsState loading={loading} error={error} retry={retry}>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Dashboard Eksekutif"
          description="Ringkasan kinerja koleksi, layanan digital, dan bebas pustaka."
          actions={[
            <Link key="collections" to="/analitik-koleksi" className="rounded-button border border-outline-strong px-4 py-2.5 font-label text-label-md text-primary hover:bg-surface-subtle">Analitik Koleksi</Link>,
            <Link key="loans" to="/analitik-peminjaman" className="rounded-button border border-outline-strong px-4 py-2.5 font-label text-label-md text-primary hover:bg-surface-subtle">Analitik Peminjaman</Link>,
            <Link key="satisfaction" to="/kepuasan-pengguna" className="rounded-button bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary">Indeks Kepuasan</Link>,
          ]}
        />
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Total Koleksi" value={number(totals.titles)} detail={`${number(totals.copies)} eksemplar fisik`} />
          <Metric label="Peminjaman" value={number(data.summary.loans)} detail="Data ringkasan pada periode berjalan" />
          <Metric label="Akses Koleksi Digital" value={number(data.summary.digital_access)} detail="Akses tercatat pada periode berjalan" />
          <Metric
            label="Waktu Penerbitan Bebas Pustaka"
            value={data.clearances.average_processing_days == null ? "Belum ada data" : `${number(data.clearances.average_processing_days)} hari`}
            detail={`${number(data.clearances.issued)} surat telah diterbitkan`}
          />
        </section>
        <section className="grid items-start gap-6 xl:grid-cols-12">
          <Panel title="Tren Akses Digital" description="Jumlah akses digital berhasil per hari." className="xl:col-span-7">
            <div className="h-72">
              {trend.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dedbd6" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" name="Akses Digital" stroke={COLORS[1]} strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <ChartEmpty />}
            </div>
          </Panel>
          <Panel title="Wawasan Terukur" description="Ringkasan yang berasal dari data operasional." className="xl:col-span-5">
            <div className="grid gap-3">
              <Insight title="Pencarian teratas" detail={searches[0] ? `${searches[0].query} · ${number(searches[0].count)} pencarian` : "Belum ada pencarian tercatat."} />
              <Insight title="Pengajuan bebas pustaka" detail={`${number(data.clearances.pending)} pengajuan menunggu · ${percentage(data.clearances.success_rate)} telah diterbitkan`} />
              <Insight title="Kepuasan pengguna" detail={satisfaction.average == null ? "Belum ada penilaian." : `${number(satisfaction.average)} dari 5 · ${number(satisfaction.respondents)} responden`} />
            </div>
          </Panel>
        </section>
      </div>
    </AnalyticsState>
  );
}

function Insight({ title, detail }) {
  return (
    <div className="rounded-card border border-outline bg-surface-subtle p-4">
      <p className="font-label text-label-md text-on-surface">{title}</p>
      <p className="mt-1 font-body text-body-sm text-on-surface-variant">{detail}</p>
    </div>
  );
}

function CollectionAnalytics() {
  const { data, loading, error, retry } = useAnalytics(REQUESTS.collections);
  if (loading || error) return <AnalyticsState loading={loading} error={error} retry={retry} />;
  const stats = data.collections;
  const totals = stats.totals;
  const availability = totals.copies ? totals.available_copies / totals.copies * 100 : null;

  return (
    <AnalyticsState loading={loading} error={error} retry={retry}>
      <div className="flex flex-col gap-6">
        <PageHeader title="Analitik Koleksi" description="Distribusi judul, eksemplar, kategori, dan pencarian koleksi." />
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Judul Buku" value={number(totals.titles)} />
          <Metric label="Eksemplar Fisik" value={number(totals.copies)} detail={`${number(totals.available_copies)} tersedia · ${percentage(availability)}`} />
          <Metric label="Dokumen Digital" value={number(totals.digital_documents)} />
          <Metric label="Dokumen Repositori" value={number(totals.repository_documents)} />
        </section>
        <section className="grid items-start gap-6 xl:grid-cols-2">
          <Panel title="Koleksi per Program Studi" description="Jumlah judul buku aktif terdata untuk setiap program studi.">
            <div className="h-72">
              {stats.items.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.items} layout="vertical" margin={{ left: 16, right: 12 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dedbd6" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="study_program" width={120} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Judul" fill={COLORS[0]} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <ChartEmpty text="Belum ada distribusi judul berdasarkan program studi." />}
            </div>
          </Panel>
          <Panel title="Distribusi Kategori" description="Judul buku aktif per kategori koleksi.">
            <div className="h-72">
              {stats.by_category.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.by_category}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dedbd6" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={56} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Judul" fill={COLORS[1]} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <ChartEmpty text="Belum ada kategori koleksi yang terisi." />}
            </div>
          </Panel>
        </section>
        <Panel title="Pencarian Koleksi Terpopuler" description="Kata kunci yang paling sering dicari; bukan jumlah pembukaan buku.">
          <DataTable
            columns={["Kata kunci", "Jumlah pencarian"]}
            rows={data.searches.items || []}
            renderRow={(item) => <><td className="px-4 py-3 font-medium">{item.query || "Tanpa kata kunci"}</td><td className="px-4 py-3 text-right tabular-nums">{number(item.count)}</td></>}
          />
        </Panel>
      </div>
    </AnalyticsState>
  );
}

function DigitalAnalytics() {
  const { data, loading, error, retry } = useAnalytics(REQUESTS.digital);
  if (loading || error) return <AnalyticsState loading={loading} error={error} retry={retry} />;
  const digital = data.digital;

  return (
    <AnalyticsState loading={loading} error={error} retry={retry}>
      <div className="flex flex-col gap-6">
        <PageHeader title="Analitik Digital" description="Pantau koleksi digital dan repositori, aktivitas akses, serta dokumen populer." />
        <section className="grid gap-4 sm:grid-cols-3">
          <Metric
            label="Total Dokumen"
            value={number(digital.metrics.digital_documents + digital.metrics.repository_documents)}
            detail={`${number(digital.metrics.digital_documents)} koleksi digital · ${number(digital.metrics.repository_documents)} repositori`}
          />
          <Metric label="Tayangan / Pratinjau" value={number(digital.metrics.views)} detail="Akses berhasil pada periode berjalan" />
          <Metric label="Unduhan" value={number(digital.metrics.downloads)} detail="Unduhan berhasil pada periode berjalan" />
        </section>
        <Panel title="Tren Akses Digital" description="Jumlah akses berhasil per hari, mencakup koleksi digital dan repositori.">
          <div className="h-72">
            {digital.items.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={digital.items} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dedbd6" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" name="Akses" stroke={COLORS[0]} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : <ChartEmpty text="Belum ada akses digital berhasil pada periode berjalan." />}
          </div>
        </Panel>
        <section className="grid items-start gap-6 xl:grid-cols-12">
          <Panel title="Dokumen Terpopuler" className="xl:col-span-7">
            <DataTable
              columns={["Judul", "Jenis", "Akses"]}
              rows={digital.top_documents}
              renderRow={(item) => <><td className="px-4 py-3 font-medium">{item.title}</td><td className="px-4 py-3 text-on-surface-variant">{item.document_type || "—"}</td><td className="px-4 py-3 text-right tabular-nums">{number(item.count)}</td></>}
            />
          </Panel>
          <Panel title="Distribusi Jenis Dokumen" className="xl:col-span-5">
            <div className="h-72">
              {digital.by_type.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={digital.by_type} dataKey="count" nameKey="document_type" cx="50%" cy="50%" outerRadius={90} label>
                      {digital.by_type.map((item, index) => <Cell key={item.document_type} fill={COLORS[index % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : <ChartEmpty />}
            </div>
          </Panel>
        </section>
      </div>
    </AnalyticsState>
  );
}

function ClearanceAnalytics() {
  const { data, loading, error, retry } = useAnalytics(REQUESTS.clearances);
  if (loading || error) return <AnalyticsState loading={loading} error={error} retry={retry} />;
  const stats = data.clearances;

  return (
    <AnalyticsState loading={loading} error={error} retry={retry}>
      <div className="flex flex-col gap-6">
        <PageHeader title="Analitik Bebas Pustaka" description="Ringkasan status pengajuan, penerbitan surat, dan sebaran program studi." />
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Total Pengajuan" value={number(stats.total)} />
          <Metric label="Surat Diterbitkan" value={number(stats.issued)} detail={`Tingkat penerbitan ${percentage(stats.success_rate)}`} />
          <Metric label="Menunggu Proses" value={number(stats.pending)} />
          <Metric label="Rata-rata Proses" value={stats.average_processing_days == null ? "Belum ada data" : `${number(stats.average_processing_days)} hari`} detail={`${number(stats.revision_required)} perlu perbaikan`} />
        </section>
        <Panel title="Status Pengajuan">
          <div className="h-64">
            {stats.items.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.items.map((item) => ({ ...item, label: CLEARANCE_LABELS[item.status] || item.status }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dedbd6" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Pengajuan" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <ChartEmpty text="Belum ada pengajuan bebas pustaka." />}
          </div>
        </Panel>
        <Panel title="Distribusi per Program Studi">
          <DataTable
            columns={["Program Studi", "Pengajuan", "Terbit", "Perlu perbaikan", "Menunggu", "Rata-rata proses"]}
            rows={stats.by_program}
            renderRow={(item) => <>
              <td className="px-4 py-3 font-medium">{item.study_program}</td>
              <td className="px-4 py-3 text-right tabular-nums">{number(item.total)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{number(item.issued)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{number(item.revision_required)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{number(item.pending)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{item.average_processing_days == null ? "—" : `${number(item.average_processing_days)} hari`}</td>
            </>}
          />
        </Panel>
      </div>
    </AnalyticsState>
  );
}

function SatisfactionAnalytics() {
  const { data, loading, error, retry } = useAnalytics(REQUESTS.satisfaction);
  if (loading || error) return <AnalyticsState loading={loading} error={error} retry={retry} />;
  const stats = data.satisfaction;

  return (
    <AnalyticsState loading={loading} error={error} retry={retry}>
      <div className="flex flex-col gap-6">
        <PageHeader title="Kepuasan Pengguna" description="Penilaian dan umpan balik pengguna atas layanan perpustakaan pada periode berjalan." />
        <section className="grid gap-4 sm:grid-cols-3">
          <Metric label="Indeks Kepuasan" value={stats.average == null ? "Belum ada data" : `${number(stats.average)} / 5`} />
          <Metric label="Jumlah Responden" value={number(stats.respondents)} />
          <Metric label="Penilaian Positif" value={percentage(stats.positive_percent)} detail="Rating 4 atau 5 dari 5" />
        </section>
        <section className="grid items-start gap-6 xl:grid-cols-2">
          <Panel title="Penilaian per Kategori Layanan">
            <div className="h-72">
              {stats.by_service.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.by_service.map((item) => ({ ...item, label: SERVICE_LABELS[item.source_type] || item.source_type }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dedbd6" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 5]} />
                    <Tooltip />
                    <Bar dataKey="average" name="Rata-rata dari 5" fill={COLORS[2]} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <ChartEmpty text="Belum ada penilaian per layanan." />}
            </div>
            <DataTable
              columns={["Layanan", "Responden", "Rata-rata"]}
              rows={stats.by_service}
              renderRow={(item) => <><td className="px-4 py-3 font-medium">{SERVICE_LABELS[item.source_type] || item.source_type}</td><td className="px-4 py-3 text-right tabular-nums">{number(item.count)}</td><td className="px-4 py-3 text-right tabular-nums">{number(item.average)} / 5</td></>}
            />
          </Panel>
          <Panel title="Distribusi Rating">
            <div className="h-72">
              {stats.rating_distribution.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.rating_distribution.map((item) => ({ ...item, label: `${item.rating} dari 5` }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dedbd6" />
                    <XAxis dataKey="label" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Responden" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <ChartEmpty text="Belum ada rating yang masuk." />}
            </div>
          </Panel>
        </section>
        <Panel title="Umpan Balik Terbaru">
          {stats.recent_feedback.length ? (
            <div className="grid gap-3">
              {stats.recent_feedback.map((feedback, index) => (
                <article key={`${feedback.created_at}-${index}`} className="rounded-card border border-outline bg-surface-subtle p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface">{SERVICE_LABELS[feedback.source_type] || feedback.source_type} · {number(feedback.rating)} / 5</span>
                    <time className="font-body text-body-xs text-on-surface-variant">{new Date(feedback.created_at).toLocaleDateString("id-ID")}</time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap font-body text-body-sm text-on-surface">{feedback.comment}</p>
                </article>
              ))}
            </div>
          ) : <p className="font-body text-body-sm text-on-surface-variant">Belum ada komentar pada periode ini.</p>}
        </Panel>
      </div>
    </AnalyticsState>
  );
}

function DataTable({ columns, rows, renderRow }) {
  if (!rows.length) return <p className="font-body text-body-sm text-on-surface-variant">Belum ada data.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left font-body text-body-sm text-on-surface">
        <thead className="border-b border-outline bg-surface-subtle">
          <tr>{columns.map((column) => <th key={column} className="px-4 py-3 font-label text-label-md">{column}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-outline">
          {rows.map((item, index) => <tr key={item.id || item.study_program || item.category || item.query || item.title || item.source_type || item.status || item.rating || index}>{renderRow(item)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export default function LeadershipAnalytics({ view = "executive" }) {
  const pages = {
    executive: ExecutiveDashboard,
    collections: CollectionAnalytics,
    digital: DigitalAnalytics,
    clearances: ClearanceAnalytics,
    satisfaction: SatisfactionAnalytics,
  };
  const Page = pages[view];
  return Page ? <Page /> : <EmptyState title="Halaman analitik tidak ditemukan" description="Menu pimpinan belum memiliki halaman analitik yang sesuai." />;
}
