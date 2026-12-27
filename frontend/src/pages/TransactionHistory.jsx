import { useEffect, useState } from "react";
import { api } from "../api";
import { Card, EmptyState } from "../components/ui";

export default function TransactionHistory() {
  const [items, setItems] = useState([]);
  useEffect(() => { api.get("/returns/history").then(({ data }) => setItems(data.items || [])); }, []);
  if (!items.length) return <EmptyState title="Belum ada transaksi" description="Riwayat pengembalian akan tampil di sini." />;
  return <div className="space-y-3"><h1 className="font-headline text-headline-lg">Riwayat Transaksi</h1>{items.map((item) => <Card key={item.id}>Peminjaman #{item.loan_id} — Rp {Number(item.fine_amount).toLocaleString("id-ID")}</Card>)}</div>;
}
