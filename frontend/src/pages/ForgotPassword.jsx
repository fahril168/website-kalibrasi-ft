import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, KeyRound } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { api } from "../api";
import { Button, Input } from "../components/ui";

export default function ForgotPassword() {
  const [identifier, setIdentifier] = useState("");
  const request = useMutation({
    mutationFn: async () => (await api.post("/auth/forgot-password", {
      identifier: identifier.trim(),
    })).data,
  });

  function submit(event) {
    event.preventDefault();
    request.mutate();
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md flex flex-col gap-6">
        <Link to="/login" className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:text-secondary">
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Halaman Login</span>
        </Link>

        <div className="bg-surface border border-outline rounded-card p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-button bg-primary text-on-primary flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <p className="font-headline text-title-md text-primary">KALIBRASI FT</p>
              <p className="font-label text-label-sm text-on-surface-variant">Pemulihan Akses Akun</p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline text-headline-md text-on-surface">Lupa Password</h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Kirim permintaan reset kepada admin. Jika disetujui, password akun akan diatur ke password default.
            </p>
          </div>

          <form onSubmit={submit} className="flex flex-col gap-4">
            <Input
              label="Email atau NIM/NIP *"
              type="text"
              value={identifier}
              onChange={(event) => {
                setIdentifier(event.target.value);
                request.reset();
              }}
              placeholder="Masukkan email atau nomor identitas"
              maxLength={150}
              autoComplete="username"
              required
            />
            {request.isSuccess && (
              <p role="status" className="rounded-card bg-success-container p-3 font-body text-body-sm text-on-success-container">
                Jika akun cocok dan aktif, permintaan reset telah diteruskan ke admin. Hubungi admin untuk konfirmasi.
              </p>
            )}
            {request.isError && (
              <p role="alert" className="rounded-card bg-danger-container p-3 font-body text-body-sm text-on-danger-container">
                {request.error?.response?.data?.detail || "Permintaan gagal dikirim. Coba lagi."}
              </p>
            )}
            <Button type="submit" disabled={request.isPending || !identifier.trim()}>
              {request.isPending ? "Mengirim permintaan..." : "Kirim Permintaan"}
            </Button>
          </form>

          <p className="border-t border-outline pt-4 font-body text-body-sm text-on-surface-variant">
            Untuk keamanan, halaman ini tidak mengungkap apakah akun terdaftar. Admin akan memeriksa identitas sebelum menyetujui.
          </p>
        </div>
      </div>
    </div>
  );
}
