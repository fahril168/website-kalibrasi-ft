import React, { useEffect, useState } from "react";
import { BookOpen, Download, FileText } from "lucide-react";
import { api } from "../api";
import { Button, Card } from "./ui";

function formatSize(bytes) {
  if (!bytes) return "Ukuran tidak diketahui";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function messageFromError(error) {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    return data.text().then((text) => {
      try {
        return JSON.parse(text).detail || "Berkas tidak dapat diakses.";
      } catch {
        return "Berkas tidak dapat diakses.";
      }
    });
  }
  return Promise.resolve(data?.detail || "Berkas tidak dapat diakses.");
}

export default function PdfDocumentAccess({ endpoint, filename, fileSize }) {
  const [previewBlob, setPreviewBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [busy, setBusy] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!previewBlob) return undefined;
    const url = URL.createObjectURL(previewBlob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [previewBlob]);

  async function readOnline() {
    setBusy("preview");
    setErrorMessage("");
    try {
      const response = await api.get(endpoint, {
        params: { inline: true },
        responseType: "blob",
      });
      setPreviewBlob(response.data);
    } catch (error) {
      setErrorMessage(await messageFromError(error));
    } finally {
      setBusy("");
    }
  }

  async function downloadPdf() {
    setBusy("download");
    setErrorMessage("");
    try {
      const response = await api.get(endpoint, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename || "dokumen.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setErrorMessage(await messageFromError(error));
    } finally {
      setBusy("");
    }
  }

  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-button bg-primary-container text-primary">
          <FileText className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-label text-label-lg text-on-surface">
            {filename || "Dokumen PDF"}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">{formatSize(fileSize)}</p>
        </div>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Button type="button" onClick={readOnline} disabled={Boolean(busy)}>
          <BookOpen className="h-4 w-4" />
          {busy === "preview" ? "Memuat pratinjau..." : "Baca Online"}
        </Button>
        <Button type="button" variant="outline" onClick={downloadPdf} disabled={Boolean(busy)}>
          <Download className="h-4 w-4" />
          {busy === "download" ? "Mengunduh..." : "Unduh PDF"}
        </Button>
      </div>
      {errorMessage && (
        <p role="alert" className="mt-3 font-body text-body-sm text-danger">{errorMessage}</p>
      )}
      {previewUrl && (
        <iframe
          title="Pratinjau dokumen PDF"
          src={previewUrl}
          sandbox="allow-scripts"
          className="mt-4 h-[640px] w-full rounded-card border border-outline bg-surface"
        />
      )}
    </Card>
  );
}
