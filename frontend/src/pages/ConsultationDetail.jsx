import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
import { Button, Card } from "../components/ui";
import SatisfactionModal from "./SatisfactionModal";

export default function ConsultationDetail({ staff = false }) {
  const { ticketId } = useParams();
  const [ticket, setTicket] = useState(null);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [rating, setRating] = useState(false);

  const load = () => api.get(`/consultations/${ticketId}`).then(({ data }) => setTicket(data)).catch((e) => setError(e.response?.data?.detail || "Gagal memuat tiket"));

  useEffect(() => { load(); }, [ticketId]);

  const send = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post(`/consultations/${ticketId}/messages`, { body });
      setBody("");
      await load();
    } catch (e) {
      setError(e.response?.data?.detail || "Gagal mengirim");
    }
  };

  if (error) return <p className="text-danger font-body text-body-md">{error}</p>;
  if (!ticket) return <p className="font-body text-body-md text-on-surface-variant">Memuat tiket...</p>;

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">{ticket.title}</h1>
        <p className="font-body text-body-md text-on-surface-variant">Detail percakapan konsultasi pustakawan.</p>
      </div>
      <Card className="flex flex-col gap-4">
        <p className="font-body text-body-md text-on-surface">{ticket.description}</p>
        <div className="flex flex-col gap-3 border-t border-outline pt-4">
          {ticket.messages?.map((m) => (
            <div key={m.id} className="bg-surface-subtle border border-outline rounded-card p-3">
              <p className="font-body text-body-md text-on-surface">{m.body}</p>
            </div>
          ))}
          {(!ticket.messages || ticket.messages.length === 0) && (
            <p className="font-body text-body-sm text-on-surface-variant">Belum ada pesan.</p>
          )}
        </div>
        <form onSubmit={send} className="flex flex-col sm:flex-row gap-3 pt-2">
          <input className="field flex-1" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Tulis pesan..." required />
          <Button type="submit">Kirim</Button>
        </form>
        {ticket.status === "Closed" && !staff && (
          <div className="pt-2">
            <Button variant="outline" onClick={() => setRating(true)}>Beri Penilaian</Button>
          </div>
        )}
      </Card>
      {rating && <SatisfactionModal sourceType="consultation" sourceId={ticket.id} onClose={() => setRating(false)} />}
    </div>
  );
}
