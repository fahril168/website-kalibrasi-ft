import React from "react";
import { BookOpen, Compass, Landmark, Search } from "lucide-react";
import { Link } from "react-router-dom";

const values = [
  {
    icon: Search,
    title: "Temukan referensi",
    description: "Telusuri judul, penulis, penerbit, ISBN, tahun terbit, dan kategori buku.",
  },
  {
    icon: BookOpen,
    title: "Periksa ketersediaan",
    description: "Lihat informasi koleksi dan status eksemplar yang tercatat di katalog.",
  },
  {
    icon: Compass,
    title: "Jelajahi bidang ilmu",
    description: "Gunakan kategori dan program studi untuk menemukan bacaan yang relevan.",
  },
];

export default function AboutLibrary() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-10 sm:px-6 sm:py-16">
      <div className="rounded-card bg-primary p-7 text-on-primary sm:p-10">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-button bg-surface text-primary">
          <Landmark className="h-6 w-6" />
        </span>
        <p className="mt-5 font-label text-label-md uppercase tracking-wider text-primary-container">
          Perpustakaan Fakultas Teknik
        </p>
        <h1 className="mt-2 font-headline text-headline-lg sm:text-display-lg">
          Tentang Perpustakaan
        </h1>
        <p className="mt-4 max-w-3xl font-body text-body-lg text-primary-container">
          KALIBRASI FT membantu sivitas akademika menemukan dan menelusuri koleksi
          buku Perpustakaan Fakultas Teknik Universitas Halu Oleo melalui satu
          katalog digital.
        </p>
      </div>

      <section className="mt-10">
        <h2 className="font-headline text-headline-md text-on-surface">Layanan katalog</h2>
        <p className="mt-2 max-w-3xl font-body text-body-md text-on-surface-variant">
          Informasi bibliografi disajikan bersama kategori, lokasi, dan ketersediaan
          eksemplar. Status ketersediaan mengikuti data eksemplar yang dikelola
          perpustakaan.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {values.map(({ icon: Icon, title, description }) => (
            <article key={title} className="rounded-card border border-outline bg-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-button bg-secondary-container text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-headline text-title-lg text-on-surface">{title}</h3>
              <p className="mt-2 font-body text-body-sm text-on-surface-variant">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-8 rounded-card border border-outline bg-surface p-6">
        <h2 className="font-headline text-title-lg text-on-surface">Mulai menelusuri</h2>
        <p className="mt-1 font-body text-body-md text-on-surface-variant">
          Pencarian katalog buku tersedia tanpa perlu masuk ke portal.
        </p>
        <Link to="/katalog-buku" className="mt-4 inline-flex items-center rounded-button bg-primary px-4 py-2.5 font-label text-label-lg text-on-primary hover:bg-secondary">
          Buka Katalog Buku
        </Link>
      </div>
    </div>
  );
}
