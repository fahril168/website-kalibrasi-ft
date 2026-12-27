import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  BookOpen,
  ArrowRight,
  Sparkles,
  Building2,
  Cog,
  Cpu,
  Layout,
  Ship,
  Wind,
  CheckCircle2,
  Library,
  FileText,
} from "lucide-react";
import { api, resolveAssetUrl } from "../api";
import { Badge, Button, Card } from "../components/ui";

const PRODI_ICONS = {
  "Teknik Sipil": Building2,
  "Teknik Mesin": Cog,
  "Teknik Elektro": Cpu,
  Informatika: Layout,
  "Teknik Kelautan": Ship,
  "Teknik Arsitektur": Building2,
  "Teknik Lingkungan dan Rekayasa Infrastruktur": Wind,
};

const formatProgram = (program) =>
  program ? `${program.name}${program.degree ? ` (${program.degree})` : ""}` : null;

const HERO_SLIDES = [
  { src: "/hero-library.png", alt: "Ruang baca modern Perpustakaan Fakultas Teknik" },
  { src: "/ftuho.jpeg", alt: "Gedung Fakultas Teknik Universitas Halu Oleo" },
];

export default function PublicPortal() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlide((s) => (s + 1) % HERO_SLIDES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const { data: home, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["public-home"],
    queryFn: async () => (await api.get("/public/home")).data,
  });

  const stats = home?.stats;
  const programs = home?.study_programs || [];
  const programGroups = useMemo(() => {
    const groups = new Map();
    for (const item of programs) {
      if (!groups.has(item.name)) groups.set(item.name, []);
      groups.get(item.name).push(item);
    }
    return Array.from(groups, ([name, items]) => ({
      name,
      items,
      book_count: items.reduce((sum, p) => sum + (p.book_count || 0), 0),
      repository_count: items.reduce((sum, p) => sum + (p.repository_count || 0), 0),
    }));
  }, [programs]);
  const latestBooks = home?.latest_books || [];
  const latestRepo = home?.latest_repositories || [];
  const latestDigital = home?.latest_digital_collections || [];

  function handleSearch(e) {
    e.preventDefault();
    if (!search.trim()) return;
    navigate(`/katalog-buku?q=${encodeURIComponent(search.trim())}`);
  }

  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section id="beranda" className="relative overflow-hidden bg-primary border-b border-outline animate-surface-enter">
        <img src="/ftuho.jpeg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B1F36]/90 via-primary/75 to-[#0B1F36]/45 pointer-events-none"></div>
        <div className="relative z-10 max-w-[1280px] mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full bg-surface/95 text-primary shadow-sm">
              <Sparkles className="w-4 h-4 text-accent" />
              <span className="font-label text-label-md">Platform Literasi Akademik Fakultas Teknik</span>
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-on-primary text-balance drop-shadow-sm">
                Temukan Referensi, Kembangkan Pengetahuan.
              </h1>
              <p className="font-body text-body-lg text-primary-container max-w-prose text-pretty">
                Satu platform untuk menjelajahi koleksi perpustakaan, menemukan karya ilmiah, dan mengakses layanan akademik Fakultas Teknik.
              </p>
            </div>

            {/* Main Search Bar */}
            <form onSubmit={handleSearch} className="bg-surface/95 backdrop-blur-sm border border-outline-strong rounded-card p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shadow-md">
              <div className="relative flex-1 flex items-center">
                <span className="absolute left-3.5 text-on-surface-variant pointer-events-none">
                  <Search className="w-5 h-5" />
                </span>
                <input
                  type="search"
                  placeholder="Cari judul buku, penulis, ISBN, jurnal, atau tugas akhir..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-input border-0 bg-transparent text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0 outline-none"
                />
              </div>
              <Button type="submit" className="shrink-0">
                Cari Referensi
              </Button>
            </form>

            {/* Quick Search Category Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-label text-label-md text-primary-container mr-1">Pencarian cepat:</span>
              <button onClick={() => navigate("/katalog-buku")} className="px-3 py-1.5 rounded-full bg-accent text-on-accent font-label text-label-md transition-colors cursor-pointer">Semua Koleksi</button>
              <button onClick={() => navigate("/katalog-buku")} className="px-3 py-1.5 rounded-full bg-surface/90 text-on-surface hover:bg-surface font-label text-label-md transition-colors cursor-pointer">Buku Teks</button>
              <button onClick={() => navigate("/koleksi-digital")} className="px-3 py-1.5 rounded-full bg-surface/90 text-on-surface hover:bg-surface font-label text-label-md transition-colors cursor-pointer">Jurnal & E-Book</button>
              <button onClick={() => navigate("/repositori-karya-ilmiah")} className="px-3 py-1.5 rounded-full bg-surface/90 text-on-surface hover:bg-surface font-label text-label-md transition-colors cursor-pointer">Skripsi & Tesis</button>
            </div>

            {/* Dual CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/katalog-buku"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-button bg-secondary text-on-secondary hover:bg-accent font-label text-label-lg transition-colors shadow-sm"
              >
                <BookOpen className="w-4 h-4" />
                Jelajahi Koleksi
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-button bg-surface/95 text-primary border border-surface hover:bg-surface font-label text-label-lg transition-colors shadow-sm"
              >
                Akses Layanan
              </Link>
            </div>
          </div>

          {/* Hero Visual Composition */}
          <div className="lg:col-span-5 relative">
            <div className="rounded-lg overflow-hidden border border-outline bg-surface-subtle aspect-[4/3] relative">
              {HERO_SLIDES.map((item, idx) => (
                <img
                  key={item.src}
                  src={item.src}
                  alt={item.alt}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${idx === slide ? "opacity-100" : "opacity-0"}`}
                  aria-hidden={idx !== slide}
                />
              ))}
              <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/35 to-transparent pointer-events-none" />
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2">
                {HERO_SLIDES.map((item, idx) => (
                  <button
                    key={item.src}
                    type="button"
                    aria-label={`Tampilkan gambar ${idx + 1}`}
                    onClick={() => setSlide(idx)}
                    className={`h-2.5 rounded-full transition-all ${idx === slide ? "w-6 bg-white" : "w-2.5 bg-white/60 hover:bg-white/80"}`}
                  />
                ))}
              </div>
            </div>
            <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:left-5 sm:right-5 bg-surface border border-outline rounded-card p-4 flex items-center justify-between gap-4 shadow-sm animate-float-slow">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-button bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-label text-label-lg text-on-surface">Layanan Digital Aktif</p>
                  <p className="font-body text-body-sm text-on-surface-variant">Peminjaman, Bebas Pustaka &amp; Konsultasi</p>
                </div>
              </div>
              <span className="font-mono text-mono-md text-primary tabular-nums shrink-0">08:00–16:30</span>
            </div>
          </div>
        </div>
      </section>

      {isLoading ? (
        <div className="max-w-[1280px] mx-auto px-6 py-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-surface border border-outline rounded-card h-28 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="max-w-[1280px] mx-auto px-6 py-10">
          <div role="alert" className="bg-danger-container text-on-danger-container border border-danger/20 rounded-card p-6">
            <p className="font-body text-body-md">Beranda belum dapat dimuat: {error?.response?.data?.detail || error.message}</p>
            <Button variant="outline" onClick={() => refetch()} className="mt-4 border-danger/30 text-danger hover:bg-danger/10">Coba Lagi</Button>
          </div>
        </div>
      ) : (
        <>
          {/* Statistik */}
          <section className="max-w-[1280px] mx-auto px-6 py-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-5 flex flex-col gap-1 border-outline shadow-none">
                <span className="font-label text-label-md text-on-surface-variant">Total Buku Fisik</span>
                <span className="font-headline text-headline-lg text-primary tabular-nums">{stats.physical_books.toLocaleString("id-ID")}</span>
                <span className="font-body text-body-sm text-success">{stats.available_percentage}% tersedia di rak</span>
              </Card>
              <Card className="p-5 flex flex-col gap-1 border-outline shadow-none">
                <span className="font-label text-label-md text-on-surface-variant">Koleksi Digital</span>
                <span className="font-headline text-headline-lg text-primary tabular-nums">{stats.digital_collections.toLocaleString("id-ID")}</span>
                <span className="font-body text-body-sm text-on-surface-variant">E-book, jurnal &amp; prosiding</span>
              </Card>
              <Card className="p-5 flex flex-col gap-1 border-outline shadow-none">
                <span className="font-label text-label-md text-on-surface-variant">Repositori Ilmiah</span>
                <span className="font-headline text-headline-lg text-primary tabular-nums">{stats.repositories.toLocaleString("id-ID")}</span>
                <span className="font-body text-body-sm text-on-surface-variant">Skripsi, tesis &amp; disertasi</span>
              </Card>
              <Card className="p-5 flex flex-col gap-1 border-outline shadow-none">
                <span className="font-label text-label-md text-on-surface-variant">Kepuasan Layanan</span>
                <span className="font-headline text-headline-lg text-primary tabular-nums">
                  {stats.satisfaction === null ? "—" : `${stats.satisfaction}%`}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">Hasil evaluasi layanan</span>
              </Card>
            </div>
          </section>

          {/* Program Studi */}
          {programGroups.length > 0 && (
            <section className="max-w-[1280px] mx-auto px-6 py-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">Jelajahi per Program Studi</h2>
                  <p className="font-body text-body-md text-on-surface-variant">Pilih jenjang (S1/D3) pada jurusan yang sama untuk melihat referensi sesuai program studi.</p>
                </div>
                <Link to="/katalog-buku" className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline">
                  <span>Lihat semua kategori</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {programGroups.map((group, idx) => {
                  const Icon = PRODI_ICONS[group.name] || Layout;
                  const tones = [
                    "bg-primary-container text-on-primary-container",
                    "bg-secondary-container text-on-secondary-container",
                    "bg-accent-container text-on-accent-container",
                  ];
                  return (
                    <div key={group.name} className="bg-surface border border-outline rounded-card p-5 flex flex-col gap-3">
                      <div className="flex items-center gap-4">
                        <div className={`w-11 h-11 rounded-button ${tones[idx % tones.length]} flex items-center justify-center shrink-0`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-title text-title-md text-on-surface">{group.name}</h3>
                          <p className="font-body text-body-sm text-on-surface-variant">{group.book_count} Buku · {group.repository_count} Karya Ilmiah</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {group.items.map((item) => (
                          <Link
                            key={item.id}
                            to={`/katalog-buku?study_program_id=${item.id}`}
                            className="inline-flex items-center gap-1.5 rounded-button border border-outline bg-background px-3 py-1.5 font-label text-label-sm text-primary hover:border-secondary transition-colors duration-150"
                          >
                            <span>{item.degree || item.code || "Program"}</span>
                            <span className="text-on-surface-variant">· {item.book_count} Buku</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Koleksi Buku Terbaru */}
          <section id="katalog" className="max-w-[1280px] mx-auto px-6 py-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">Koleksi Buku Terbaru</h2>
                <p className="font-body text-body-md text-on-surface-variant">Referensi terbaru yang dapat ditelusuri; peminjaman online tersedia pada Tahap 02 KALIBRASI FT.</p>
              </div>
              <Link to="/katalog-buku" className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline">
                <span>Buka Katalog Lengkap</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {latestBooks.length === 0 ? (
              <div className="bg-surface border border-outline rounded-card p-10 text-center font-body text-body-md text-on-surface-variant">
                Belum ada koleksi buku yang ditampilkan.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                {latestBooks.map((book) => (
                  <article key={book.id} className="bg-surface border border-outline rounded-card overflow-hidden flex flex-col justify-between h-full">
                    <div>
                      <div className="aspect-[4/3] bg-surface-subtle overflow-hidden border-b border-outline">
                        {book.cover_image ? (
                          <img src={resolveAssetUrl(book.cover_image)} alt={book.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-surface-subtle text-outline">
                            <Library className="w-12 h-12 mb-2" />
                            <span className="text-[10px] font-medium uppercase text-center line-clamp-2 px-2">{book.title}</span>
                          </div>
                        )}
                      </div>
                      <div className="p-5 flex flex-col gap-1.5">
                        <span className="font-label text-label-md text-primary">{formatProgram(book.study_program) || book.category?.name || "Koleksi FT"} · {book.publication_year}</span>
                        <h3 className="font-title text-title-md text-on-surface line-clamp-2">{book.title}</h3>
                        <p className="font-body text-body-sm text-on-surface-variant">{book.authors.map((a) => a.name).join(", ") || "Penulis belum dicantumkan"}</p>
                      </div>
                    </div>
                    <footer className="px-5 py-3.5 flex items-center justify-between border-t border-outline">
                      <Badge variant={book.availability_status === "available" ? "success" : "warning"}>
                        {book.availability_badge}
                      </Badge>
                      <Link to={`/buku/${book.id}`} className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:text-secondary">
                        <span>Detail</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </footer>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Karya Ilmiah Terbaru & Koleksi Digital Unggulan */}
          <section id="repositori" className="max-w-[1280px] mx-auto px-6 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Karya Ilmiah Terbaru */}
              <div className="lg:col-span-7 bg-surface border border-outline rounded-card p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-headline text-title-lg text-on-surface">Karya Ilmiah Terbaru</h2>
                    <p className="font-body text-body-sm text-on-surface-variant">Repositori tugas akhir dan tesis Fakultas Teknik</p>
                  </div>
                  <Link to="/repositori-karya-ilmiah" className="font-label text-label-md text-primary hover:underline">Semua Repositori</Link>
                </div>
                <div className="divide-y divide-outline">
                  {latestRepo.map((item) => (
                    <div key={item.id} className="py-3.5 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container">
                          {item.document_type} · {formatProgram(item.study_program) || "Umum"}
                        </span>
                        <span className="font-label text-label-md text-on-surface-variant tabular-nums">{item.publication_year}</span>
                      </div>
                      <Link to={`/repositori-karya-ilmiah/${item.id}`} className="font-title text-title-md text-on-surface hover:text-primary transition-colors line-clamp-1">{item.title}</Link>
                      <p className="font-body text-body-sm text-on-surface-variant">{item.author_name} · Pembimbing: {item.supervisor_name || "—"}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Koleksi Digital Unggulan */}
              <div id="koleksi-digital" className="lg:col-span-5 bg-surface border border-outline rounded-card p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-headline text-title-lg text-on-surface">Koleksi Digital Unggulan</h2>
                    <p className="font-body text-body-sm text-on-surface-variant">Jurnal, e-book, dan modul pembelajaran daring</p>
                  </div>
                  <Link to="/koleksi-digital" className="font-label text-label-md text-primary hover:underline">Lihat Semua</Link>
                </div>
                <div className="flex flex-col gap-3">
                  {latestDigital.map((item) => (
                    <Link key={item.id} to={`/koleksi-digital/${item.id}`} className="p-4 rounded-card border border-outline bg-background flex items-start justify-between gap-3 hover:border-secondary transition-colors">
                      <div className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-primary">{item.document_type_label || item.document_type} · {item.access_label || item.access_level}</span>
                        <h3 className="font-title text-title-md text-on-surface line-clamp-1">{item.title}</h3>
                        <p className="font-body text-body-sm text-on-surface-variant">{formatProgram(item.study_program) || "Umum"} · {item.publication_year}</p>
                      </div>
                      <FileText className="w-5 h-5 text-primary shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Informasi Layanan */}
          <section id="layanan" className="max-w-[1280px] mx-auto px-6 py-10">
            <div id="tentang" className="bg-primary text-on-primary rounded-lg p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 flex flex-col gap-3">
                <h2 className="font-headline text-headline-md text-on-primary">Layanan Terpadu Perpustakaan Fakultas Teknik</h2>
                <p className="font-body text-body-md text-primary-container max-w-prose">
                  Akses pengajuan peminjaman buku, verifikasi surat bebas pustaka berbasis QR Code, dan konsultasi literatur langsung dengan pustakawan spesialis teknik.
                </p>
              </div>
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-surface text-on-surface rounded-card p-4">
                  <p className="font-label text-label-md text-secondary">Jam Layanan</p>
                  <p className="font-title text-title-md mt-1">Senin–Jumat</p>
                  <p className="font-body text-body-sm text-on-surface-variant tabular-nums">08:00 – 16:30 WIB</p>
                </div>
                <div className="bg-surface text-on-surface rounded-card p-4">
                  <p className="font-label text-label-md text-secondary">Bebas Pustaka</p>
                  <p className="font-title text-title-md mt-1">Verifikasi Digital</p>
                  <p className="font-body text-body-sm text-on-surface-variant">Terbit surat PDF + QR</p>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
