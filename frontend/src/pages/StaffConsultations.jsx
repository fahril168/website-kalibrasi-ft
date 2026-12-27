import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge, ButtonLink, Card, EmptyState } from "../components/ui";

export default function StaffConsultations() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/consultations")
      .then(({ data }) => setItems(data.items || []))
      .catch((e) => setError(e.response?.data?.detail || "Gagal memuat konsultasi"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="font-body text-body-md text-on-surface-variant">Memuat tiket konsultasi...</p>;
  if (error) return <Card><p className="font-body text-body-md text-danger">{error}</p></Card>;
  if (!items.length) return <EmptyState title="Tidak ada tiket" description="Antrean konsultasi kosong." />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Konsultasi Masuk</h1>
        <p className="font-body text-body-md text-on-surface-variant">Kelola tiket konsultasi yang masuk dari pengguna.</p>
      </div>
      <div className="grid gap-4">
        {items.map((item) => (
          <Card key={item.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <Link className="font-label text-label-lg text-primary hover:text-secondary" to={`/konsultasi-masuk/${item.id}`}>{item.title}</Link>
              <p className="mt-1 font-body text-body-sm text-on-surface-variant">{item.category || "Umum"}</p>
              <Badge className="mt-2" variant={item.status === "Closed" ? "neutral" : "primary"}>{item.status}</Badge>
            </div>
            <ButtonLink variant="outline" to={`/konsultasi-masuk/${item.id}`}>Buka Tiket</ButtonLink>
          </Card>
        ))}
      </div>
    </div>
  );
}
