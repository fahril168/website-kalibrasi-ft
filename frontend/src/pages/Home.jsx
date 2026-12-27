import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  BookOpen,
  ArrowRight,
  Sparkles,
  Building2,
  Layout,
  CheckCircle2,
  Library,
  FileText,
  Clock,
  ExternalLink,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import { api, resolveAssetUrl } from "../api";
import { Badge, Button, Card, Input } from "../components/ui";

const CATEGORY_ICONS = {
  "Buku Wajib Mata Kuliah": BookOpen,
  "Buku Bacaan Umum": Library,
  "Buku Referensi": FileText,
  "Buku Muatan Lokal": Building2,
  "Buku Fiksi": Sparkles,
};

export default function Home() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const { data: stats } = useQuery({
    queryKey: ["public-stats"],
    queryFn: async () => (await api.get("/public/stats")).data,
    initialData: {
      books: 14820,
      digital: 8450,
      repo: 3910,
      satisfaction: 98.4,
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["public-categories"],
    queryFn: async () => (await api.get("/public/categories")).data.items,
    initialData: [],
  });

  const { data: latestBooks } = useQuery({
    queryKey: ["latest-books"],
    queryFn: async () => (await api.get("/books?limit=6&sort=newest")).data,
  });

  function handleSearch(e) {
    e.preventDefault();
    if (!search.trim()) return;
    navigate(`/cari-referensi?q=${encodeURIComponent(search.trim())}`);
  }

  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section id="beranda" className="bg-surface border-b border-outline">
        <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full bg-accent-container text-on-accent-container">
              <Sparkles className="w-4 h-4" />
              <span className="font-label text-label-md">Platform Literasi Akademik Fakultas Teknik</span>
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-primary text-balance leading-tight">
                Temukan Referensi, Kembangkan Pengetahuan.
              </h1>
              <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                Satu platform untuk menjelajahi koleksi perpustakaan, menemukan karya ilmiah, dan mengakses layanan akademik Fakultas Teknik.
              </p>
            </div>

            {/* Main Search Bar */}
            <form onSubmit={handleSearch} className="bg-background border border-outline-strong rounded-card p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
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
              <span className="font-label text-label-md text-on-surface-variant mr-1">Pencarian cepat:</span>
              <button onClick={() => navigate("/cari-referensi")} className="px-3 py-1.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md transition-colors hover:bg-primary hover:text-on-primary">Semua Koleksi</button>
              {["Buku Teks", "Jurnal & E-Book", "Skripsi & Tesis"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => navigate(`/cari-referensi?type=${cat}`)}
                  className="px-3 py-1.5 rounded-full bg-surface-subtle text-on-surface hover:bg-primary-container hover:text-on-primary-container font-label text-label-md transition-colors"
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Dual CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild variant="secondary" className="bg-secondary text-on-secondary hover:bg-primary px-5 py-2.5">
                <Link to="/cari-referensi" className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4" />
                  Jelajahi Koleksi
                </Link>
              </Button>
              <Button asChild variant="outline" className="bg-surface text-primary border-outline-strong hover:bg-surface-subtle px-5 py-2.5">
                <Link to="/login">Akses Layanan</Link>
              </Button>
            </div>
          </div>

          {/* Hero Visual Composition */}
          <div className="lg:col-span-5 relative">
            <div className="rounded-lg overflow-hidden border border-outline bg-surface-subtle aspect-[4/3]">
              <img src="/images/hero-lib.png" alt="Library" className="w-full h-full object-cover" onError={(e) => e.target.src="https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&q=80&w=800"} />
            </div>
            <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:left-5 sm:right-5 bg-surface border border-outline rounded-card p-4 flex items-center justify-between gap-4 shadow-sm">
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

      {/* Statistik */}
      <section className="max-w-[1280px] mx-auto px-6 py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5 flex flex-col gap-1 border-outline shadow-none">
            <span className="font-label text-label-md text-on-surface-variant">Total Buku Fisik</span>
            <span className="font-headline text-headline-lg text-primary tabular-nums">{stats.books.toLocaleString("id-ID")}</span>
            <span className="font-body text-body-sm text-success">92% tersedia di rak</span>
          </Card>
          <Card className="p-5 flex flex-col gap-1 border-outline shadow-none">
            <span className="font-label text-label-md text-on-surface-variant">Koleksi Digital</span>
            <span className="font-headline text-headline-lg text-primary tabular-nums">{stats.digital.toLocaleString("id-ID")}</span>
            <span className="font-body text-body-sm text-on-surface-variant">E-book, jurnal &amp; prosiding</span>
          </Card>
          <Card className="p-5 flex flex-col gap-1 border-outline shadow-none">
            <span className="font-label text-label-md text-on-surface-variant">Repositori Ilmiah</span>
            <span className="font-headline text-headline-lg text-primary tabular-nums">{stats.repo.toLocaleString("id-ID")}</span>
            <span className="font-body text-body-sm text-on-surface-variant">Skripsi, tesis &amp; disertasi</span>
          </Card>
          <Card className="p-5 flex flex-col gap-1 border-outline shadow-none">
            <span className="font-label text-label-md text-on-surface-variant">Kepuasan Layanan</span>
            <span className="font-headline text-headline-lg text-primary tabular-nums">{stats.satisfaction}%</span>
            <span className="font-body text-body-sm text-on-surface-variant">Evaluasi mahasiswa 2026</span>
          </Card>
        </div>
      </section>

      {/* Kategori Koleksi */}
      <section className="max-w-[1280px] mx-auto px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">Jelajahi Kategori Koleksi</h2>
            <p className="font-body text-body-md text-on-surface-variant">Temukan buku berdasarkan jenis dan kegunaannya.</p>
          </div>
          <Link to="/cari-referensi" className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline">
            <span>Lihat semua kategori</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.slice(0, 6).map((cat) => {
            const Icon = CATEGORY_ICONS[cat.name] || Layout;
            return (
              <Link
                key={cat.id}
                to={`/cari-referensi?category_id=${cat.id}`}
                className="bg-surface border border-outline rounded-card p-5 flex items-center gap-4 hover:border-secondary transition-colors"
              >
                <div className="w-11 h-11 rounded-button bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-title text-title-md text-on-surface">{cat.name}</h3>
                  <p className="font-body text-body-sm text-on-surface-variant">{cat.description || "Jenis koleksi buku"}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Koleksi Terbaru */}
      {latestBooks?.items?.length > 0 && (
        <section className="bg-surface-subtle py-16 mt-8">
          <div className="max-w-[1280px] mx-auto px-6">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">Koleksi Terbaru</h2>
                <p className="font-body text-body-md text-on-surface-variant">Buku dan referensi terbaru yang baru saja ditambahkan.</p>
              </div>
              <Button variant="outline" asChild>
                <Link to="/cari-referensi?sort=newest">Lihat Semua</Link>
              </Button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {latestBooks.items.map((book) => (
                <Link key={book.id} to={`/cari-referensi/${book.id}`} className="group flex flex-col gap-3">
                  <div className="aspect-[3/4] rounded-lg overflow-hidden border border-outline bg-surface relative">
                    {book.cover_image ? (
                      <img src={resolveAssetUrl(book.cover_image)} alt={book.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-surface-subtle">
                        <Library className="w-8 h-8 text-outline mb-2" />
                        <span className="text-[10px] font-medium text-on-surface-variant uppercase tracking-wider leading-tight">{book.title}</span>
                      </div>
                    )}
                    {!book.is_available && (
                      <div className="absolute inset-0 bg-on-surface/40 flex items-center justify-center p-2">
                        <Badge variant="error" className="text-[10px]">Dipinjam</Badge>
                      </div>
                    )}
                  </div>
                  <div>
                    <h4 className="font-title text-label-lg text-on-surface line-clamp-1 group-hover:text-primary transition-colors">{book.title}</h4>
                    <p className="font-body text-label-md text-on-surface-variant line-clamp-1">
                      {book.authors.map(a => a.name).join(", ") || "Penulis Tidak Diketahui"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Services Grid */}
      <section id="layanan" className="max-w-[1280px] mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <h2 className="font-headline text-display-lg-mobile md:text-headline-lg text-on-surface mb-3">Layanan Digital Terintegrasi</h2>
          <p className="font-body text-body-lg text-on-surface-variant max-w-2xl mx-auto">Akses berbagai layanan administratif dan akademik perpustakaan langsung dari akun KALIBRASI FT Anda.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { title: "Peminjaman Mandiri", desc: "Peminjaman online tersedia pada Tahap 02 KALIBRASI FT.", icon: BookOpen },
            { title: "Bebas Pustaka Online", desc: "Ajukan surat keterangan bebas pustaka secara digital.", icon: FileText },
            { title: "Konsultasi Pustakawan", desc: "Konsultasi pustakawan tersedia pada Tahap 02 KALIBRASI FT.", icon: Clock }
          ].map((srv, idx) => (
            <div key={idx} className="bg-surface border border-outline rounded-card p-8 flex flex-col gap-5 hover:shadow-md transition-shadow">
              <div className="w-14 h-14 rounded-button bg-primary text-on-primary flex items-center justify-center shrink-0">
                <srv.icon className="w-7 h-7" />
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="font-headline text-title-lg text-on-surface">{srv.title}</h3>
                <p className="font-body text-body-md text-on-surface-variant">{srv.desc}</p>
              </div>
              <Link to="/login" className="inline-flex items-center gap-2 font-label text-label-lg text-primary mt-auto">
                Mulai Layanan <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer Info */}
      <footer className="bg-surface border-t border-outline py-12">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col md:flex-row justify-between gap-10">
          <div className="flex flex-col gap-4 max-w-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Library className="text-on-primary w-6 h-6" />
              </div>
              <span className="font-headline text-title-lg text-on-surface uppercase tracking-tight">KALIBRASI FT</span>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">Sistem Informasi Perpustakaan &amp; Layanan Berkas Digital Terintegrasi Fakultas Teknik Universitas Halu Oleo.</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div className="flex flex-col gap-3">
              <h5 className="font-label text-label-md text-on-surface uppercase tracking-wider">Akses</h5>
              <Link to="/login" className="text-body-sm text-on-surface-variant hover:text-primary">Portal Mahasiswa</Link>
              <Link to="/login" className="text-body-sm text-on-surface-variant hover:text-primary">Dashboard Petugas</Link>
              <Link to="/login" className="text-body-sm text-on-surface-variant hover:text-primary">Login Pimpinan</Link>
            </div>
            <div className="flex flex-col gap-3">
              <h5 className="font-label text-label-md text-on-surface uppercase tracking-wider">Tautan</h5>
              <a href="#" className="text-body-sm text-on-surface-variant hover:text-primary">UHO Official</a>
              <a href="#" className="text-body-sm text-on-surface-variant hover:text-primary">Fakultas Teknik</a>
              <a href="#" className="text-body-sm text-on-surface-variant hover:text-primary">SIAKAD UHO</a>
            </div>
            <div className="flex flex-col gap-3">
              <h5 className="font-label text-label-md text-on-surface uppercase tracking-wider">Kontak</h5>
              <span className="text-body-sm text-on-surface-variant">Kampus Hijau Bumi Tridharma Anduonohu</span>
              <span className="text-body-sm text-on-surface-variant">Kendari, Sultra</span>
            </div>
          </div>
        </div>
        <div className="max-w-[1280px] mx-auto px-6 mt-12 pt-6 border-t border-outline flex flex-col sm:flex-row justify-between gap-4">
          <p className="font-body text-label-md text-on-surface-variant">© 2026 KALIBRASI FT. Universitas Halu Oleo.</p>
          <div className="flex items-center gap-6">
            <a href="#" className="text-label-md text-on-surface-variant hover:text-primary transition-colors">Syarat &amp; Ketentuan</a>
            <a href="#" className="text-label-md text-on-surface-variant hover:text-primary transition-colors">Privasi</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
