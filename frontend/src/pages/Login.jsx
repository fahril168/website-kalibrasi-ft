import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { BookOpen, QrCode, MessageSquare, ShieldAlert, AlertCircle, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button, Input } from "../components/ui";

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const pad = (n) => String(n).padStart(2, "0");
function formatWita(date) {
  const hari = HARI[date.getDay()];
  const bulan = BULAN[date.getMonth()];
  return `${hari}, ${date.getDate()} ${bulan} ${date.getFullYear()} • ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} WITA`;
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState(() => localStorage.getItem("remember_identifier") || "");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem("remember_identifier")));
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const mutation = useMutation({
    mutationFn: () => login(identifier.trim(), password),
    onSuccess: () => {
      if (remember) localStorage.setItem("remember_identifier", identifier.trim());
      else localStorage.removeItem("remember_identifier");
      navigate("/dashboard", { replace: true });
    },
    onError: (err) => {
      setError(
        err.response?.status === 429
          ? err.response.data.detail
          : err.response?.data?.detail || "Server tidak dapat dihubungi"
      );
    },
  });

  function submit(e) {
    e.preventDefault();
    setError("");
    if (!identifier.trim()) return setError("Email atau NIM wajib diisi.");
    if (!password) return setError("Kata sandi wajib diisi.");
    mutation.mutate();
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-background eng-grid-bg text-on-background">
      <aside className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-primary text-on-primary p-12 flex-col justify-between">
        <img
          src="/ftuho.jpeg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/95 via-primary/85 to-[#0D233D]/95"></div>
        <div className="absolute inset-0 eng-grid-dark pointer-events-none"></div>

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="w-10 h-10 rounded-button bg-surface p-1 flex items-center justify-center shadow-sm overflow-hidden">
              <img src="/uho-logo.png" alt="UHO" className="w-full h-full object-contain" />
            </div>
            <div>
              <p className="font-headline text-title-lg text-on-primary">KALIBRASI FT</p>
              <p className="font-label text-label-md text-primary-container">Fakultas Teknik</p>
            </div>
          </Link>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-secondary/40 backdrop-blur-sm border border-primary-container/20 font-mono text-[11px] leading-4 tabular-nums text-on-primary shrink-0">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-accent"></span>
            </span>
            <span>{formatWita(now)}</span>
          </div>
        </div>

        <div className="relative z-10 flex flex-col gap-6 max-w-md">
          <h1 className="font-headline text-headline-lg text-on-primary text-balance">
            Portal Akademik &amp; Layanan Perpustakaan Terintegrasi
          </h1>
          <p className="font-body text-body-md text-primary-container text-pretty">
            Masuk untuk mengunduh karya ilmiah dan mengajukan surat bebas pustaka. Peminjaman dan konsultasi pustakawan tersedia pada Tahap 02 KALIBRASI FT.
          </p>
          <div className="flex flex-col gap-3 pt-2">
            {[
              [BookOpen, "Akses katalog dan koleksi perpustakaan"],
              [QrCode, "Surat bebas pustaka digital terverifikasi"],
              [MessageSquare, "Peminjaman dan konsultasi: Tahap 02 KALIBRASI FT"],
            ].map(([Icon, text]) => (
              <div key={text} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-button bg-secondary/90 text-on-secondary flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="font-body text-body-md text-on-primary">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 font-body text-body-sm text-primary-container">
          Akun dikelola oleh Administrator Akademik Fakultas Teknik.
        </p>
      </aside>

      <main className="lg:col-span-7 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:text-secondary">
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </Link>
          </div>

          <div className="bg-surface border border-outline rounded-card p-6 sm:p-8 flex flex-col gap-6">
            <div className="flex flex-col gap-1.5">
              <div className="lg:hidden flex items-center gap-2.5 mb-2">
                <div className="w-8 h-8 rounded-button bg-surface p-1 flex items-center justify-center overflow-hidden border border-outline">
                  <img src="/uho-logo.png" alt="UHO" className="w-full h-full object-contain" />
                </div>
                <span className="font-headline text-title-md text-primary">KALIBRASI FT</span>
              </div>
              <h2 className="font-headline text-headline-md text-on-surface">Masuk ke Akun Anda</h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Masukkan NIM atau email institusi yang terdaftar.
              </p>
            </div>

            {error && (
              <div role="alert" className="p-3.5 rounded-input bg-danger-container text-on-danger-container flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span className="font-body text-body-sm">{error}</span>
              </div>
            )}

            <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
              <Input
                label="Email atau NIM"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="E1E100001 atau nama@example.com"
                autoComplete="username"
              />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="password" className="font-label text-label-md text-on-surface">Kata Sandi</label>
                <div className="relative flex items-center">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    autoComplete="current-password"
                    className="field pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    className="absolute right-2.5 p-1.5 rounded-sm text-on-surface-variant hover:text-on-surface"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded-sm border-outline-strong text-primary focus:ring-secondary"
                  />
                  <span className="font-body text-body-sm text-on-surface">Ingat saya</span>
                </label>
                <Link to="/lupa-password" className="font-label text-label-md text-secondary hover:text-primary">
                  Lupa kata sandi?
                </Link>
              </div>

              <Button type="submit" disabled={mutation.isPending} className="mt-2 w-full">
                {mutation.isPending ? "Memverifikasi akun..." : "Masuk ke Portal"}
              </Button>
            </form>

            <div className="pt-4 border-t border-outline flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-on-surface-variant mt-0.5 shrink-0" />
              <p className="font-body text-body-sm text-on-surface-variant">
                Pendaftaran akun mandiri dinonaktifkan. Hubungi bagian akademik atau administrator perpustakaan jika mengalami kendala akses.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
