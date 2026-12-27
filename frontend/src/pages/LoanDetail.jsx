import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api";
import { Button, Card } from "../components/ui";

export default function LoanDetail({ staff = false }) {
  const { loanId } = useParams();
  const navigate = useNavigate();
  const [loan, setLoan] = useState(null);
  const [error, setError] = useState("");
  const action = async (name) => {
    try { await api.patch(`/loans/${loanId}/${name}`); const { data } = await api.get(`/loans/${loanId}`); setLoan(data); }
    catch (e) { setError(e.response?.data?.detail || "Tindakan gagal"); }
  };
  useEffect(() => { api.get(`/loans/${loanId}`).then(({ data }) => setLoan(data)).catch((e) => setError(e.response?.data?.detail || "Gagal memuat detail")); }, [loanId]);
  if (error) return <p className="text-danger font-body text-body-md">{error}</p>;
  if (!loan) return <p className="font-body text-body-md text-on-surface-variant">Memuat detail...</p>;
  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Detail Peminjaman #{loan.id}</h1>
          <p className="font-body text-body-md text-on-surface-variant">Informasi lengkap transaksi peminjaman buku.</p>
        </div>
        <Button variant="outline" onClick={() => navigate(-1)}>Kembali</Button>
      </div>
      <Card className="flex flex-col gap-4">
        <div className="flex justify-between items-center pb-3 border-b border-outline">
          <span className="font-label text-label-md text-on-surface-variant">Status Peminjaman</span>
          <span className="font-semibold text-on-surface">{loan.status}</span>
        </div>
        <div className="flex justify-between items-center pb-3 border-b border-outline">
          <span className="font-label text-label-md text-on-surface-variant">Jatuh Tempo</span>
          <span className="font-mono text-mono-md text-on-surface">{loan.due_date ? new Date(loan.due_date).toLocaleString("id-ID") : "—"}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="font-label text-label-md text-on-surface-variant">Denda</span>
          <span className="font-mono text-mono-md text-on-surface">Rp {Number(loan.fine_amount || 0).toLocaleString("id-ID")}</span>
        </div>
        {staff && (
          <div className="pt-4 border-t border-outline flex flex-wrap gap-3">
            {loan.status === "Pending" && <Button onClick={() => action("approve")}>Setujui</Button>}
            {loan.status === "Pending" && <Button variant="outline" onClick={() => action("reject")}>Tolak</Button>}
            {loan.status === "Approved" && <Button onClick={() => action("ready")}>Siap Diambil</Button>}
            {loan.status === "Ready for Pickup" && <Button onClick={() => action("pickup")}>Konfirmasi Serah</Button>}
          </div>
        )}
        {!staff && ["Borrowed", "Overdue"].includes(loan.status) && (
          <div className="pt-4 border-t border-outline">
            <Button variant="outline" onClick={() => action("renew")}>Perpanjang Peminjaman</Button>
          </div>
        )}
        {!staff && ["Pending", "Approved", "Ready for Pickup"].includes(loan.status) && (
          <div className="pt-2">
            <Button variant="danger" onClick={() => action("cancel")}>Batalkan Peminjaman</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
