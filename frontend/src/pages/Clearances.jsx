import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Button, Card, EmptyState } from "../components/ui";
import SatisfactionModal from "./SatisfactionModal";

export default function Clearances() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [rating, setRating] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  useEffect(() => { api.get("/clearances/my").then(({ data }) => setItems(data.items || [])).catch((e) => setError(e.response?.data?.detail || "Gagal memuat pengajuan")); }, []);

  const downloadLetter = async (item) => {
    setError("");
    setDownloadingId(item.id);
    try {
      const res = await api.get(`/clearances/${item.id}/letter`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${item.letter_number || "surat-bebas-pustaka"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      setError(e.response?.data?.detail || "Gagal mengunduh surat.");
    } finally {
      setDownloadingId(null);
    }
  };

  if (error && !items.length) return <p className="text-danger font-body text-body-md">{error}</p>;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Bebas Pustaka</h1>
          <p className="font-body text-body-md text-on-surface-variant">Kelola pengajuan surat keterangan bebas pustaka perpustakaan.</p>
        </div>
        <Link to="/bebas-pustaka/pengajuan">
          <Button>Ajukan Bebas Pustaka</Button>
        </Link>
      </div>
      {error && <p className="text-danger font-body text-body-md">{error}</p>}
      {!items.length ? (
        <EmptyState title="Belum ada pengajuan" description="Ajukan surat keterangan bebas pustaka." />
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-mono text-mono-md text-primary">{item.reference_number}</p>
                <p className="font-body text-body-md text-on-surface mt-1">Status: <span className="font-semibold">{item.status}</span></p>
              </div>
              {item.letter_number && (
                <div className="flex items-center gap-3">
                  <Button variant="outline" onClick={() => downloadLetter(item)} disabled={downloadingId === item.id}>
                    {downloadingId === item.id ? "Mengunduh..." : "Unduh Surat"}
                  </Button>
                  <Button variant="outline" onClick={()=>setRating({sourceType:"clearance",sourceId:item.id})}>Beri Penilaian</Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
      {rating && <SatisfactionModal sourceType={rating.sourceType} sourceId={rating.sourceId} onClose={()=>setRating(null)} />}
    </div>
  );
}
