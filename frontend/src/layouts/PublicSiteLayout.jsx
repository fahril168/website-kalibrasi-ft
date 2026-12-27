import React, { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Clock, LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../api";

const links = [
  ["Beranda", "/"],
  ["Katalog Buku", "/katalog-buku"],
  ["Koleksi Digital", "/koleksi-digital"],
  ["Repositori", "/repositori-karya-ilmiah"],
  ["Tentang Perpustakaan", "/tentang-perpustakaan"],
];

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const pad = (n) => String(n).padStart(2, "0");

function formatWita(date) {
  const hari = HARI[date.getDay()];
  const bulan = BULAN[date.getMonth()];
  return `${hari}, ${date.getDate()} ${bulan} ${date.getFullYear()} • ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} WITA`;
}

export function PublicSiteLayout() {
  const { user } = useAuth();
  const [now, setNow] = useState(() => new Date());
  const { data: home } = useQuery({
    queryKey: ["public-home"],
    queryFn: async () => (await api.get("/public/home")).data,
  });

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const stats = home?.stats;
  const totalKoleksi =
    stats
      ? (stats.physical_books || 0) + (stats.digital_collections || 0) + (stats.repositories || 0)
      : null;
  const tickerText = `Layanan ${home?.library_name || "Perpustakaan Fakultas Teknik UHO"} buka Senin–Jumat, 08.00–16.30 WITA${
    totalKoleksi !== null ? ` • ${totalKoleksi.toLocaleString("id-ID")} koleksi referensi & karya ilmiah tersedia` : ""
  } • Pengajuan layanan digital dapat dipantau langsung di portal`;

  return (
    <div className="flex min-h-screen flex-col bg-background eng-grid-bg text-on-background font-body antialiased">
      <header className="sticky top-0 z-30 bg-surface border-b border-outline">
        <div className="bg-primary text-on-primary border-b border-primary-container/20">
          <div className="max-w-[1280px] mx-auto px-6 h-9 flex items-center justify-between gap-4 text-label-sm">
            <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
              <span className="inline-flex items-center gap-1.5 shrink-0 font-label font-semibold text-accent-container">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-accent"></span>
                </span>
                <span>LIVE</span>
              </span>
              <div className="overflow-hidden whitespace-nowrap flex-1 min-w-0" aria-label="Informasi layanan">
                <div className="animate-ticker items-center gap-8 font-body text-label-sm text-primary-container">
                  <span>{tickerText}</span>
                  <span aria-hidden="true">{tickerText}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 font-mono text-label-sm tabular-nums text-on-primary">
              <Clock className="w-3.5 h-3.5 text-accent-container" aria-hidden="true" />
              <span>{formatWita(now)}</span>
            </div>
          </div>
        </div>
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 shrink-0" aria-label="KALIBRASI FT beranda">
            <div className="w-9 h-9 rounded-button bg-surface p-1 flex items-center justify-center overflow-hidden">
              <img src="/uho-logo.png" alt="UHO" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-title-md text-primary leading-tight">KALIBRASI FT</span>
              <span className="font-label text-label-sm text-on-surface-variant leading-tight">
                {home?.library_name || "Perpustakaan FT UHO"}
              </span>
            </div>
          </Link>
          <nav className="hidden lg:flex items-center gap-6" aria-label="Navigasi Publik">
            {links.map(([label, to]) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `font-label text-label-lg transition-colors duration-150 ${
                    isActive ? "text-primary font-semibold" : "text-on-surface-variant hover:text-primary"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to={user ? "/dashboard" : "/login"}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-button bg-primary text-on-primary hover:bg-secondary transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span className="font-label text-label-lg">{user ? "Portal Saya" : "Masuk Portal"}</span>
            </Link>
          </div>
        </div>
        <nav className="flex gap-5 overflow-x-auto border-t border-outline px-4 py-2.5 lg:hidden" aria-label="Navigasi seluler">
          {links.map(([label, to]) => (
            <NavLink key={to} to={to} end={to === "/"} className="shrink-0 font-label text-label-md text-on-surface-variant">
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <Outlet />

      <footer className="bg-surface border-t border-outline mt-8">
        <div className="max-w-[1280px] mx-auto px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-button bg-surface p-1 flex items-center justify-center overflow-hidden">
              <img src="/uho-logo.png" alt="UHO" className="w-full h-full object-contain" />
            </div>
            <div>
              <p className="font-headline text-title-md text-primary">KALIBRASI FT</p>
              <p className="font-body text-body-sm text-on-surface-variant">
                {home?.library_name || home?.faculty_name || "Perpustakaan Fakultas Teknik Universitas Halu Oleo"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-body-sm text-on-surface-variant">
            <Link to="/katalog-buku" className="hover:text-primary">Katalog Buku</Link>
            <Link to="/koleksi-digital" className="hover:text-primary">Koleksi Digital</Link>
            <Link to="/repositori-karya-ilmiah" className="hover:text-primary">Repositori</Link>
            <Link to="/tentang-perpustakaan" className="hover:text-primary">Tentang Perpustakaan</Link>
            <Link to={user ? "/dashboard" : "/login"} className="hover:text-primary">
              {user ? "Portal Saya" : "Masuk Portal"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
