import { useState } from "react";
import { api } from "../api";
import { Button, Card, Input, Select } from "../components/ui";

export default function Returns() {
  const [loanId, setLoanId] = useState("");
  const [condition, setCondition] = useState("good");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      await api.post("/returns", {
        loan_id: Number(loanId),
        condition,
        note: note || null,
      });
      setMessage("Pengembalian berhasil diproses.");
      setLoanId("");
      setNote("");
    } catch (e) {
      setError(e.response?.data?.detail || "Gagal memproses pengembalian.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Pengembalian</h1>
        <p className="font-body text-body-md text-on-surface-variant">Proses pengembalian buku berdasarkan ID peminjaman.</p>
      </div>
      <Card className="max-w-xl">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Input label="ID Peminjaman" value={loanId} onChange={(e) => setLoanId(e.target.value)} placeholder="Masukkan ID peminjaman" required inputMode="numeric" />
          <Select label="Kondisi Buku" value={condition} onChange={(e) => setCondition(e.target.value)}>
            <option value="good">Baik</option>
            <option value="damaged">Rusak</option>
            <option value="lost">Hilang</option>
          </Select>
          <Input label="Catatan (opsional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Tambahkan catatan" />
          {error && <p className="font-body text-body-sm text-danger">{error}</p>}
          {message && <p className="font-body text-body-sm text-success">{message}</p>}
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>{saving ? "Memproses..." : "Proses Pengembalian"}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
