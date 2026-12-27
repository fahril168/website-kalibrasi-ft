import { useEffect, useState } from "react";
import { api } from "../api";
import { Badge, ButtonLink, Card, EmptyState } from "../components/ui";

export default function IncomingLoans() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/loans")
      .then(({ data }) => setLoans((data.items || []).filter((loan) => loan.status === "Pending")))
      .catch((e) => setError(e.response?.data?.detail || "Gagal memuat peminjaman masuk"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="font-body text-body-md text-on-surface-variant">Memuat peminjaman masuk...</p>;
  if (error) return <Card><p className="font-body text-body-md text-danger">{error}</p></Card>;
  if (!loans.length) return <EmptyState title="Tidak ada peminjaman masuk" description="Permintaan baru akan tampil di sini." />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Peminjaman Masuk</h1>
        <p className="font-body text-body-md text-on-surface-variant">Permintaan peminjaman yang menunggu persetujuan.</p>
      </div>
      <div className="grid gap-4">
        {loans.map((loan) => (
          <Card key={loan.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="font-label text-label-lg text-on-surface">Peminjaman #{loan.id}</p>
              <p className="font-body text-body-sm text-on-surface-variant">{loan.book_title || loan.book?.title || "Judul buku tidak tersedia"}</p>
              <Badge className="mt-2" variant="warning">{loan.status}</Badge>
            </div>
            <ButtonLink variant="outline" to={`/peminjaman-masuk/${loan.id}`}>Proses</ButtonLink>
          </Card>
        ))}
      </div>
    </div>
  );
}
