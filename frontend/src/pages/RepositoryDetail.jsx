import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Copy, FileText } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { Badge, Card } from "../components/ui";
import PdfDocumentAccess from "../components/PdfDocumentAccess";

const ACCESS_LABELS = {
  full_access: ["Akses Terbuka", "success"],
  restricted: ["Sivitas FT", "primary"],
  metadata_only: ["Metadata saja", "warning"],
  abstract_only: ["Abstrak saja", "neutral"],
};
const errorMessage = (error) =>
  error?.response?.data?.detail || "Informasi karya ilmiah belum dapat dimuat.";

export default function RepositoryDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const repositoryQuery = useQuery({
    queryKey: ["repository-detail", id, user?.id],
    queryFn: async () => (await api.get(`/repositories/${id}`)).data,
  });
  const accessQuery = useQuery({
    queryKey: ["repository-access", id, user?.id],
    queryFn: async () => (await api.get(`/repositories/${id}/access`)).data,
    enabled: repositoryQuery.isSuccess,
  });
  const citation = useMemo(() => {
    const item = repositoryQuery.data;
    if (!item) return "";
    return `${item.author_name}. (${item.publication_year || "t.t."}). ${item.title} [${item.document_type.replace(/_/g, " ")}]. Repositori KALIBRASI FT.`;
  }, [repositoryQuery.data]);

  if (repositoryQuery.isLoading) {
    return <div className="mx-auto max-w-[1280px] px-4 py-12 font-body text-body-md text-on-surface-variant">Memuat karya ilmiah...</div>;
  }
  if (repositoryQuery.isError) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-12">
        <p role="alert" className="rounded-card bg-danger-container p-5 font-body text-body-md text-on-danger-container">
          {errorMessage(repositoryQuery.error)}
        </p>
        <Link to="/repositori-karya-ilmiah" className="mt-5 inline-flex items-center gap-2 font-label text-label-lg text-primary">
          <ArrowLeft className="h-4 w-4" /> Kembali ke repositori
        </Link>
      </div>
    );
  }

  const item = repositoryQuery.data;
  const access = accessQuery.data || item.access;
  const [accessLabel, accessVariant] = ACCESS_LABELS[item.access_level] || ACCESS_LABELS.metadata_only;
  const metadata = [
    ["Penulis", item.author_name],
    ["NIM", item.student_number],
    ["Dosen pembimbing", item.supervisor_name],
    ["Program studi", item.study_program?.name],
    ["Tahun publikasi", item.publication_year],
    ["Jenis dokumen", item.document_type.replace(/_/g, " ")],
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");

  async function copyCitation() {
    setCopyError("");
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopyError("Sitasi tidak dapat disalin dari browser ini.");
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6 sm:py-10">
      <nav className="mb-5 flex flex-wrap items-center gap-2 font-body text-body-sm text-on-surface-variant" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-primary">Beranda</Link>
        <span>/</span>
        <Link to="/repositori-karya-ilmiah" className="hover:text-primary">Repositori Karya Ilmiah</Link>
        <span>/</span>
        <span className="text-on-surface">Detail Karya Ilmiah</span>
      </nav>
      <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_0.7fr]">
        <Card>
          <div className="flex flex-wrap gap-2">
            <Badge variant="primary">{item.document_type.replace(/_/g, " ")}</Badge>
            <Badge variant={accessVariant}>{accessLabel}</Badge>
          </div>
          <h1 className="mt-4 font-headline text-headline-lg text-on-surface sm:text-[32px] sm:leading-[40px]">
            {item.title}
          </h1>
          <dl className="mt-5 grid gap-4 rounded-card border border-outline bg-surface-subtle p-4 sm:grid-cols-2">
            {metadata.map(([label, value]) => (
              <div key={label}>
                <dt className="font-label text-label-md text-on-surface-variant">{label}</dt>
                <dd className="mt-1 break-words font-body text-body-md text-on-surface">{value}</dd>
              </div>
            ))}
          </dl>
          <section className="mt-6">
            <h2 className="font-headline text-title-lg text-on-surface">Abstrak</h2>
            <p className="mt-2 whitespace-pre-line font-body text-body-md leading-relaxed text-on-surface-variant">
              {item.abstract || "Abstrak tidak tersedia pada tingkat akses ini."}
            </p>
          </section>
          {item.keywords && (
            <section className="mt-5">
              <h2 className="font-headline text-title-md text-on-surface">Kata Kunci</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {item.keywords.split(",").map((keyword) => (
                  <span key={keyword} className="rounded-full bg-surface-subtle px-3 py-1 font-body text-body-sm text-on-surface">
                    {keyword.trim()}
                  </span>
                ))}
              </div>
            </section>
          )}
          {access?.requires_login && (
            <div className="mt-6 rounded-card border border-primary/20 bg-primary-container p-4">
              <p className="font-label text-label-lg text-on-primary-container">Akses terbatas untuk warga Fakultas Teknik</p>
              <p className="mt-1 font-body text-body-sm text-on-primary-container">
                Masuk ke portal untuk membaca atau mengunduh naskah lengkap.
              </p>
              <Link to="/login" className="mt-3 inline-flex rounded-button bg-primary px-4 py-2 font-label text-label-md text-on-primary">
                Masuk Portal
              </Link>
            </div>
          )}
          {item.access_level === "abstract_only" && (
            <p className="mt-6 rounded-card bg-surface-subtle p-4 font-body text-body-sm text-on-surface-variant">
              Naskah lengkap tidak tersedia untuk diunduh; abstrak dapat dibaca secara terbuka.
            </p>
          )}
          {item.access_level === "metadata_only" && (
            <p className="mt-6 rounded-card bg-warning-container p-4 font-body text-body-sm text-on-warning-container">
              Karya ini hanya menyediakan informasi bibliografi.
            </p>
          )}
        </Card>

        <aside className="flex flex-col gap-4">
          {accessQuery.isError && (
            <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-sm text-on-danger-container">
              {errorMessage(accessQuery.error)}
            </p>
          )}
          {access?.can_preview && item.has_file ? (
            <PdfDocumentAccess
              endpoint={`/repositories/${item.id}/file`}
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
                    {access?.message || "Naskah PDF belum tersedia."}
                  </p>
                </div>
              </div>
            </Card>
          )}
          <Card className="p-5">
            <h2 className="font-headline text-title-md text-on-surface">Informasi Sitasi (APA)</h2>
            <p className="mt-3 rounded-card bg-surface-subtle p-4 font-body text-body-sm text-on-surface-variant">
              {citation}
            </p>
            <button
              type="button"
              onClick={copyCitation}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-button border border-outline-strong bg-surface px-4 py-2.5 font-label text-label-md text-primary hover:bg-surface-subtle"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Sitasi tersalin" : "Salin Sitasi"}
            </button>
            {copyError && <p role="status" className="mt-2 font-body text-body-sm text-danger">{copyError}</p>}
          </Card>
          <Link to="/repositori-karya-ilmiah" className="inline-flex items-center gap-2 font-label text-label-md text-primary">
            <ArrowLeft className="h-4 w-4" /> Kembali ke repositori
          </Link>
        </aside>
      </div>
    </div>
  );
}
