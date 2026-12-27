import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { Badge, Card } from "../components/ui";
import PdfDocumentAccess from "../components/PdfDocumentAccess";

const ACCESS_LABELS = {
  public: ["Akses Terbuka", "success"],
  restricted: ["Sivitas FT", "primary"],
  external: ["Sumber eksternal", "neutral"],
  metadata_only: ["Metadata saja", "warning"],
};
const errorMessage = (error) =>
  error?.response?.data?.detail || "Informasi koleksi digital belum dapat dimuat.";

function formatSize(bytes) {
  return bytes ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : "—";
}

export default function DigitalCollectionDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const collectionQuery = useQuery({
    queryKey: ["digital-collection-detail", id, user?.id],
    queryFn: async () => (await api.get(`/digital-collections/${id}`)).data,
  });
  const accessQuery = useQuery({
    queryKey: ["digital-collection-access", id, user?.id],
    queryFn: async () => (await api.get(`/digital-collections/${id}/access`)).data,
    enabled: collectionQuery.isSuccess,
  });

  if (collectionQuery.isLoading) {
    return <div className="mx-auto max-w-[1280px] px-4 py-12 font-body text-body-md text-on-surface-variant">Memuat detail dokumen...</div>;
  }
  if (collectionQuery.isError) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-12">
        <p role="alert" className="rounded-card bg-danger-container p-5 font-body text-body-md text-on-danger-container">
          {errorMessage(collectionQuery.error)}
        </p>
        <Link to="/koleksi-digital" className="mt-5 inline-flex items-center gap-2 font-label text-label-lg text-primary">
          <ArrowLeft className="h-4 w-4" /> Kembali ke koleksi digital
        </Link>
      </div>
    );
  }

  const item = collectionQuery.data;
  const access = accessQuery.data || item.access;
  const [accessLabel, accessVariant] = ACCESS_LABELS[item.access_level] || ACCESS_LABELS.metadata_only;
  const metadata = [
    ["Penulis / lembaga", item.authors],
    ["Program studi", item.study_program?.name],
    ["Tahun publikasi", item.publication_year],
    ["Kata kunci", item.keywords],
    ["Format berkas", item.has_file ? "PDF" : null],
    ["Ukuran berkas", item.has_file ? formatSize(item.file_size) : null],
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6 sm:py-10">
      <nav className="mb-5 flex flex-wrap items-center gap-2 font-body text-body-sm text-on-surface-variant" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-primary">Beranda</Link>
        <span>/</span>
        <Link to="/koleksi-digital" className="hover:text-primary">Koleksi Digital</Link>
        <span>/</span>
        <span className="text-on-surface">Detail Koleksi Digital</span>
      </nav>
      <div className="grid items-start gap-5 lg:grid-cols-[1.25fr_0.9fr]">
        <Card>
          <div className="flex flex-wrap gap-2">
            <Badge variant="primary">{item.document_type.replace(/_/g, " ")}</Badge>
            <Badge variant={accessVariant}>{accessLabel}</Badge>
          </div>
          <h1 className="mt-4 font-headline text-headline-lg text-on-surface sm:text-[32px] sm:leading-[40px]">
            {item.title}
          </h1>
          <p className="mt-2 font-body text-body-md text-on-surface-variant">
            {[item.authors, item.study_program?.name, item.publication_year].filter(Boolean).join(" · ") || "Metadata penulis belum tersedia"}
          </p>
          {metadata.length > 0 && (
            <dl className="mt-6 grid gap-4 rounded-card border border-outline bg-surface-subtle p-4 sm:grid-cols-2">
              {metadata.map(([label, value]) => (
                <div key={label}>
                  <dt className="font-label text-label-md text-on-surface-variant">{label}</dt>
                  <dd className="mt-1 break-words font-body text-body-md text-on-surface">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <section className="mt-6">
            <h2 className="font-headline text-title-lg text-on-surface">Abstrak / Deskripsi</h2>
            <p className="mt-2 whitespace-pre-line font-body text-body-md leading-relaxed text-on-surface-variant">
              {item.abstract || "Deskripsi belum tersedia untuk koleksi ini."}
            </p>
          </section>
          {access?.requires_login && (
            <div className="mt-6 rounded-card border border-primary/20 bg-primary-container p-4">
              <p className="font-label text-label-lg text-on-primary-container">Akses terbatas untuk warga Fakultas Teknik</p>
              <p className="mt-1 font-body text-body-sm text-on-primary-container">
                Masuk ke portal untuk membaca atau mengunduh dokumen.
              </p>
              <Link to="/login" className="mt-3 inline-flex rounded-button bg-primary px-4 py-2 font-label text-label-md text-on-primary">
                Masuk Portal
              </Link>
            </div>
          )}
          {item.access_level === "metadata_only" && (
            <p className="mt-6 rounded-card bg-warning-container p-4 font-body text-body-sm text-on-warning-container">
              Koleksi ini hanya menyediakan informasi bibliografi; berkas tidak dapat dibaca atau diunduh.
            </p>
          )}
        </Card>

        <aside className="flex flex-col gap-4">
          {accessQuery.isError && (
            <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">
              {errorMessage(accessQuery.error)}
            </p>
          )}
          {item.access_level === "external" ? (
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-button bg-primary-container text-primary">
                  <ExternalLink className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-headline text-title-lg text-on-surface">Sumber Eksternal</h2>
                  <p className="font-body text-body-sm text-on-surface-variant">Dokumen dibuka melalui situs penerbit.</p>
                </div>
              </div>
              {access?.external_url && (
                <a
                  href={access.external_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-button bg-primary px-4 py-3 font-label text-label-lg text-on-primary hover:bg-secondary"
                >
                  Buka Sumber Eksternal <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </Card>
          ) : access?.can_preview && item.has_file ? (
            <PdfDocumentAccess
              endpoint={`/digital-collections/${item.id}/file`}
              filename={item.original_filename}
              fileSize={item.file_size}
            />
          ) : (
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-on-surface-variant" />
                <div>
                  <h2 className="font-headline text-title-lg text-on-surface">Berkas &amp; Akses</h2>
                  <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                    {access?.message || "Berkas PDF belum tersedia."}
                  </p>
                </div>
              </div>
            </Card>
          )}
          <Link to="/koleksi-digital" className="inline-flex items-center gap-2 font-label text-label-md text-primary">
            <ArrowLeft className="h-4 w-4" /> Kembali ke koleksi digital
          </Link>
        </aside>
      </div>
    </div>
  );
}
