import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { Badge, Button, Card } from "../components/ui";

export default function PublicClearanceVerify() {
  const { code } = useParams();
  const [identifier, setIdentifier] = useState(code || "");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const verify = async (value) => {
    const query = value.trim();
    if (!query) {
      setError("Masukkan nomor surat atau kode verifikasi.");
      setData(null);
      return;
    }
    if (query.toUpperCase().startsWith("BP-")) {
      setError("Nomor BP adalah nomor pengajuan, bukan nomor surat resmi. Gunakan nomor pada surat yang sudah diterbitkan atau kode dari QR.");
      setData(null);
      return;
    }
    setLoading(true);
    setError("");
    setData(null);
    try {
      const { data: result } = await api.get("/clearances/verify", {
        params: { identifier: query },
      });
      setData(result);
    } catch (e) {
      setError(e.response?.status === 404
        ? "Surat tidak ditemukan, belum diterbitkan, atau tidak berlaku. Pastikan nomor surat atau kode QR sudah benar."
        : e.response?.data?.detail || "Verifikasi surat gagal. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setIdentifier(code || "");
    setData(null);
    setError("");
    if (code) verify(code);
  }, [code]);

  const submit = (event) => {
    event.preventDefault();
    verify(identifier);
  };

  const issuedDate = data?.issued_at
    ? new Date(data.issued_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "-";

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <header>
        <h1 className="font-headline text-headline-lg text-on-surface">Verifikasi Surat</h1>
        <p className="mt-1 font-body text-body-md text-on-surface-variant">
          Periksa keaslian Surat Keterangan Bebas Pustaka menggunakan nomor surat atau kode dari QR.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <Card className="flex flex-col gap-5 lg:col-span-5">
          <h2 className="font-headline text-title-lg text-on-surface">Masukkan Data Surat</h2>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 font-label text-label-md text-on-surface">
              Nomor Surat / Kode Verifikasi
              <input
                type="text"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                maxLength={100}
                autoComplete="off"
                className="w-full rounded-input border border-outline-strong bg-surface px-3.5 py-2.5 font-mono text-mono-md text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </label>
            <Button type="submit" disabled={loading} className="self-start">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" />
                {loading ? "Memverifikasi..." : "Verifikasi Sekarang"}
              </span>
            </Button>
          </form>
          <p className="font-body text-body-sm text-on-surface-variant">
            Masukkan nomor surat resmi atau kode dari QR surat terbit. Nomor pengajuan dengan awalan BP- tidak dapat digunakan untuk verifikasi surat.
          </p>
        </Card>

        <Card className="flex min-h-64 flex-col gap-5 lg:col-span-7">
          {loading ? (
            <p role="status" className="font-body text-body-md text-on-surface-variant">Memverifikasi surat…</p>
          ) : error ? (
            <div role="alert">
              <h2 className="font-headline text-title-lg text-danger">Surat Tidak Valid</h2>
              <p className="mt-2 font-body text-body-md text-on-surface-variant">{error}</p>
            </div>
          ) : data ? (
            <>
              <div className="flex items-start justify-between gap-4 border-b border-outline pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-success-container text-on-success-container">
                    <BadgeCheck className="h-6 w-6" />
                  </span>
                  <div>
                    <h2 className="font-headline text-title-lg text-on-surface">Surat Sah &amp; Terdaftar</h2>
                    <p className="font-body text-body-sm text-on-surface-variant">Data ini cocok dengan arsip surat KALIBRASI FT.</p>
                  </div>
                </div>
                <Badge variant="success">Valid</Badge>
              </div>
              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-card border border-outline bg-background p-3.5">
                  <dt className="font-label text-label-sm text-on-surface-variant">Nama Mahasiswa</dt>
                  <dd className="mt-1 font-headline text-title-md text-on-surface">{data.student_name}</dd>
                </div>
                <div className="rounded-card border border-outline bg-background p-3.5">
                  <dt className="font-label text-label-sm text-on-surface-variant">NIM &amp; Program Studi</dt>
                  <dd className="mt-1 font-body text-body-md font-medium text-on-surface">
                    {data.student_number || "-"} · {data.study_program || "-"}
                  </dd>
                </div>
                <div className="rounded-card border border-outline bg-background p-3.5">
                  <dt className="font-label text-label-sm text-on-surface-variant">Nomor Surat Resmi</dt>
                  <dd className="mt-1 break-all font-mono text-mono-md text-primary">{data.letter_number}</dd>
                </div>
                <div className="rounded-card border border-outline bg-background p-3.5">
                  <dt className="font-label text-label-sm text-on-surface-variant">Tanggal Terbit</dt>
                  <dd className="mt-1 font-body text-body-md font-medium text-on-surface">{issuedDate}</dd>
                </div>
              </dl>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-center">
              <p className="max-w-md font-body text-body-md text-on-surface-variant">
                Hasil verifikasi surat akan ditampilkan di sini.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
