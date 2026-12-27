import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { api } from "../api";
import { Card } from "../components/ui";

export default function DashboardAnalytics() {
  const [summary, setSummary] = useState(null);
  const [digital, setDigital] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get("/dashboard/summary"), api.get("/dashboard/digital")])
      .then(([summaryResult, digitalResult]) => {
        setSummary(summaryResult.data);
        setDigital(digitalResult.data.items || []);
      })
      .catch((requestError) => {
        setError(requestError.response?.data?.detail || "Gagal memuat analitik.");
      });
  }, []);

  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!summary) return <p role="status">Memuat analitik…</p>;

  const cards = [
    ["Pengunjung", summary.visitors],
    ["Peminjaman", summary.loans],
    ["Buku", summary.books],
    ["Eksemplar tersedia", summary.available_copies],
    ["Akses digital", summary.digital_access],
    ["Bebas pustaka", summary.clearances],
    ["Kepuasan", summary.satisfaction ?? "Belum ada data"],
  ];

  return (
    <div className="space-y-5">
      <h1 className="font-headline text-headline-lg">Laporan Perpustakaan</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <Card key={label}>
            <p className="text-on-surface-variant">{label}</p>
            <b className="text-title-lg">{value}</b>
          </Card>
        ))}
      </div>
      <Card>
        <h2 className="font-headline text-title-lg">Akses Digital</h2>
        <div className="h-64">
          {digital.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={digital}>
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line dataKey="count" stroke="#8a2b2b" />
              </LineChart>
            </ResponsiveContainer>
          ) : <p>Tidak ada data.</p>}
        </div>
      </Card>
    </div>
  );
}
