import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge, Button, Card, ConfirmDialog, EmptyState } from "../components/ui";

const STATUS_LABELS = {
  Submitted: "Diajukan",
  "Under Verification": "Sedang Diverifikasi",
  "Revision Required": "Perlu Perbaikan",
  Approved: "Disetujui",
  Issued: "Surat Terbit",
  Rejected: "Ditolak",
  Cancelled: "Dibatalkan",
};

export default function StaffClearances({ mode = "verification" }) {
  const issuanceMode = mode === "issuance";
  const endpoint = issuanceMode ? "/clearances/issuance" : "/clearances/verification-queue";
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmAction, setConfirmAction] = useState(null); // { item, action: 'approve' }
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNotes, setRejectNotes] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelNotes, setCancelNotes] = useState("");
  const [acting, setActing] = useState(false);
  const [issueTarget, setIssueTarget] = useState(null);
  const [issueNumber, setIssueNumber] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [viewTarget, setViewTarget] = useState(null);
  const [viewUrl, setViewUrl] = useState("");
  const [documentPreview, setDocumentPreview] = useState(null);
  const previewTimer = useRef(null);
  const previewUrlRef = useRef("");
  const documentPreviewUrlRef = useRef("");

  const setPreview = (url) => {
    if (previewUrlRef.current) window.URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = url;
    setPreviewUrl(url);
  };

  const load = async (targetPage = page) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(endpoint, { params: { page: targetPage, limit: 20 } });
      setItems(data.items || []);
      setPage(data.page || targetPage);
      setPages(data.pages || 0);
      setTotal(data.total || 0);
    } catch (e) {
      setError(e.response?.data?.detail || (issuanceMode
        ? "Gagal memuat antrean penerbitan surat."
        : "Gagal memuat antrean verifikasi bebas pustaka."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
    return () => {
      if (previewTimer.current) clearTimeout(previewTimer.current);
      if (previewUrlRef.current) window.URL.revokeObjectURL(previewUrlRef.current);
      if (documentPreviewUrlRef.current) window.URL.revokeObjectURL(documentPreviewUrlRef.current);
    };
  }, [endpoint]);

  const doVerify = async (item, requestRevision = false) => {
    const notes = requestRevision
      ? window.prompt("Tuliskan hal yang perlu diperbaiki:", "")
      : null;
    if (requestRevision && notes === null) return;
    if (requestRevision && !notes.trim()) {
      setError("Catatan perbaikan wajib diisi.");
      return;
    }
    setError("");
    setActing(true);
    try {
      await api.patch(`/clearances/${item.id}/verify`, { notes: notes?.trim() || null });
      await load();
    } catch (e) {
      setError(e.response?.data?.detail || "Tindakan gagal.");
    } finally {
      setActing(false);
    }
  };

  const doConfirmAction = async () => {
    if (!confirmAction || confirmAction.action !== "approve") return;
    setError("");
    setActing(true);
    try {
      await api.patch(`/clearances/${confirmAction.item.id}/approve`, {});
      setConfirmAction(null);
      await load();
    } catch (e) {
      setError(e.response?.data?.detail || "Tindakan gagal.");
    } finally {
      setActing(false);
    }
  };

  const doReject = async () => {
    if (!rejectTarget) return;
    if (!rejectNotes.trim()) { setError("Alasan penolakan wajib diisi."); return; }
    setError("");
    setActing(true);
    try {
      await api.patch(`/clearances/${rejectTarget.id}/reject`, { notes: rejectNotes.trim() });
      setRejectTarget(null);
      setRejectNotes("");
      await load();
    } catch (e) {
      setError(e.response?.data?.detail || "Tindakan gagal.");
    } finally {
      setActing(false);
    }
  };

  const refreshPreview = async (clearanceId, number) => {
    setPreviewLoading(true);
    setError("");
    try {
      const res = await api.get(`/clearances/${clearanceId}/preview`, {
        params: number ? { letter_number: number } : {},
        responseType: "blob",
      });
      setPreview(window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" })));
      return res.headers?.["x-letter-number"] || "";
    } catch (e) {
      setError(e.response?.data?.detail || "Gagal memuat pratinjau surat.");
      return "";
    } finally {
      setPreviewLoading(false);
    }
  };

  const openIssue = async (item) => {
    setIssueTarget(item);
    setIssueNumber("");
    setPreview("");
    setError("");
    const suggested = await refreshPreview(item.id, "");
    if (suggested) setIssueNumber(suggested);
  };

  const closeIssue = () => {
    if (previewTimer.current) clearTimeout(previewTimer.current);
    setIssueTarget(null);
    setPreview("");
  };

  const onIssueNumberChange = (value) => {
    setIssueNumber(value);
    if (!issueTarget) return;
    if (previewTimer.current) clearTimeout(previewTimer.current);
    previewTimer.current = setTimeout(() => refreshPreview(issueTarget.id, value.trim()), 500);
  };

  const doIssue = async () => {
    if (!issueTarget) return;
    if (!issueNumber.trim()) { setError("Nomor surat wajib diisi."); return; }
    if (previewTimer.current) clearTimeout(previewTimer.current);
    setError("");
    setActing(true);
    try {
      await api.post(`/clearances/${issueTarget.id}/issue`, { letter_number: issueNumber.trim() });
      closeIssue();
      await load();
    } catch (e) {
      setError(e.response?.data?.detail || "Tindakan gagal.");
    } finally {
      setActing(false);
    }
  };

  const doCancel = async () => {
    if (!cancelTarget) return;
    setError("");
    setActing(true);
    try {
      await api.post(`/clearances/${cancelTarget.id}/cancel`, { notes: cancelNotes.trim() || null });
      setCancelTarget(null);
      setCancelNotes("");
      await load();
    } catch (e) {
      setError(e.response?.data?.detail || "Tindakan gagal.");
    } finally {
      setActing(false);
    }
  };

  const openView = async (item) => {
    setError("");
    try {
      const res = await api.get(`/clearances/${item.id}/letter`, { responseType: "blob" });
      if (viewUrl) window.URL.revokeObjectURL(viewUrl);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      setViewUrl(url);
      setViewTarget(item);
    } catch (e) {
      setError(e.response?.data?.detail || "Gagal memuat surat.");
    }
  };

  const closeView = () => {
    if (viewUrl) window.URL.revokeObjectURL(viewUrl);
    setViewUrl("");
    setViewTarget(null);
  };

  const downloadLetter = async (item) => {
    setError("");
    try {
      const res = await api.get(`/clearances/${item.id}/letter`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${item.letter_number || "surat-bebas-pustaka"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      setError(e.response?.data?.detail || "Gagal mengunduh surat.");
    }
  };

  const openDocumentPreview = async (item, document) => {
    setError("");
    try {
      const res = await api.get(`/clearances/${item.id}/documents/${document.id}`, { responseType: "blob" });
      if (documentPreviewUrlRef.current) window.URL.revokeObjectURL(documentPreviewUrlRef.current);
      const url = window.URL.createObjectURL(res.data);
      documentPreviewUrlRef.current = url;
      setDocumentPreview({
        name: document.original_filename,
        url,
      });
    } catch (e) {
      setError(e.response?.data?.detail || "Gagal memuat dokumen pendukung.");
    }
  };

  const closeDocumentPreview = () => {
    if (documentPreviewUrlRef.current) window.URL.revokeObjectURL(documentPreviewUrlRef.current);
    documentPreviewUrlRef.current = "";
    setDocumentPreview(null);
  };

  if (loading) return <p className="font-body text-body-md text-on-surface-variant">Memuat antrean...</p>;
  if (!items.length && error) return <Card><p className="font-body text-body-md text-danger">{error}</p><Button className="mt-4" variant="outline" onClick={() => load(page)}>Coba Lagi</Button></Card>;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              {issuanceMode ? "Penerbitan Surat Bebas Pustaka" : "Verifikasi Bebas Pustaka"}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {issuanceMode
                ? "Terbitkan surat untuk pengajuan yang telah disetujui atau kelola arsip surat terbit."
                : "Periksa pengajuan, tanggungan perpustakaan, dan dokumen pendukung sebelum memberi keputusan."}
            </p>
          </div>
          {issuanceMode && (
            <Link to="/verifikasi-surat" className="inline-flex items-center justify-center rounded-button border border-outline-strong bg-surface px-4 py-2.5 font-label text-label-md text-primary hover:bg-surface-subtle">
              Verifikasi Surat
            </Link>
          )}
        </div>
      </div>
      {error && <Card><p className="font-body text-body-md text-danger">{error}</p></Card>}
      {!items.length ? (
        <EmptyState
          title={issuanceMode ? "Belum ada surat untuk diproses" : "Tidak ada pengajuan menunggu verifikasi"}
          description={issuanceMode
            ? "Pengajuan yang disetujui akan muncul di antrean penerbitan surat."
            : "Pengajuan baru akan muncul di sini setelah mahasiswa mengirimkannya."}
        />
      ) : (
      <div className="grid gap-4">
        {items.map((item) => (
          <Card key={item.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex flex-col gap-1">
                <p className="font-label text-label-lg text-on-surface">{item.reference_number || `BP-${item.id}`}</p>
                <p className="font-body text-body-sm font-medium text-on-surface">Nama: {item.student_name || item.user_name || "Mahasiswa"}</p>
                <p className="font-body text-body-xs text-on-surface-variant">NIM: {item.student_number || "-"}</p>
                <p className="font-body text-body-xs text-on-surface-variant">Prodi: {item.study_program || "-"}</p>
                <p className="font-body text-body-xs text-on-surface-variant">Keperluan: {item.purpose || "-"}</p>
                {item.letter_number && (
                  <p className="font-body text-body-xs font-medium text-primary">No Surat: {item.letter_number}</p>
                )}
                {!issuanceMode && (
                  <div className="mt-2 rounded-card border border-outline bg-background p-3">
                    <p className="font-label text-label-sm text-on-surface">Pemeriksaan Tanggungan</p>
                    {item.obligations?.length ? item.obligations.map((obligation) => (
                      <p key={obligation} className="mt-1 font-body text-body-sm text-danger">{obligation}</p>
                    )) : (
                      <p className="mt-1 font-body text-body-sm text-on-surface-variant">Tidak ada tanggungan aktif yang terdeteksi.</p>
                    )}
                  </div>
                )}
                {item.documents && item.documents.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {item.documents.map((doc) => (
                      <Button key={doc.id} variant="outline" onClick={() => openDocumentPreview(item, doc)}>
                        Pratinjau: {doc.original_filename}
                      </Button>
                    ))}
                  </div>
                )}
                <Badge className="mt-2 w-max" variant={item.status === "Approved" || item.status === "Issued" ? "success" : item.status === "Rejected" || item.status === "Cancelled" ? "danger" : "neutral"}>{STATUS_LABELS[item.status] || item.status}</Badge>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                {!issuanceMode && item.status === "Submitted" && (
                  <>
                    <Button variant="outline" disabled={acting} onClick={() => doVerify(item)}>Mulai Verifikasi</Button>
                    <Button variant="danger" disabled={acting} onClick={() => doVerify(item, true)}>Minta Perbaikan</Button>
                  </>
                )}
                {!issuanceMode && item.status === "Under Verification" && (
                  <>
                    <Button variant="outline" disabled={acting} onClick={() => setConfirmAction({ item, action: "approve" })}>Setujui</Button>
                    <Button variant="danger" disabled={acting} onClick={() => { setRejectTarget(item); setRejectNotes(""); setError(""); }}>Tolak</Button>
                  </>
                )}
                {issuanceMode && item.status === "Approved" && <Button disabled={acting} onClick={() => openIssue(item)}>Pratinjau & Terbitkan</Button>}
                {issuanceMode && item.status === "Issued" && (
                  <>
                    <Button variant="outline" onClick={() => openView(item)}>Lihat Surat</Button>
                    <Button variant="outline" onClick={() => downloadLetter(item)}>Unduh Surat</Button>
                  </>
                )}
                {(!issuanceMode && ["Submitted", "Under Verification", "Revision Required"].includes(item.status)
                  || issuanceMode && ["Approved", "Issued"].includes(item.status)) && (
                  <Button variant="outline" disabled={acting} onClick={() => { setCancelTarget(item); setCancelNotes(""); setError(""); }}>Batalkan</Button>
                )}
              </div>
          </Card>
        ))}
      </div>
      )}
      {pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <p className="font-body text-body-sm text-on-surface-variant">Total {total} pengajuan</p>
          <div className="flex gap-2">
            <Button variant="outline" disabled={page <= 1 || loading} onClick={() => load(page - 1)}>Sebelumnya</Button>
            <span className="self-center font-body text-body-sm text-on-surface-variant">{page} / {pages}</span>
            <Button variant="outline" disabled={page >= pages || loading} onClick={() => load(page + 1)}>Berikutnya</Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={doConfirmAction}
        title="Setujui Pengajuan"
        message={`Setujui pengajuan ${confirmAction?.item?.reference_number || ""} atas nama ${confirmAction?.item?.student_name || "mahasiswa"}?`}
        confirmLabel="Ya, Setujui"
        variant="primary"
        loading={acting}
      />

      {issuanceMode && issueTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/40 backdrop-blur-sm animate-surface-enter" role="dialog" aria-modal="true" aria-label="Pratinjau Penerbitan Surat">
          <div className="bg-surface w-full max-w-4xl max-h-[92vh] rounded-card shadow-xl border border-outline overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-outline flex flex-col gap-2">
              <h3 className="font-headline text-title-lg text-on-surface">Pratinjau Penerbitan Surat</h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                {issueTarget.reference_number} — {issueTarget.student_name || "Mahasiswa"} ({issueTarget.student_number || "-"})
              </p>
              <label className="font-body text-body-sm font-medium text-on-surface flex flex-col gap-1">
                Nomor Surat
                <input
                  type="text"
                  value={issueNumber}
                  onChange={(e) => onIssueNumberChange(e.target.value)}
                  placeholder="Nomor surat sesuai format yang berlaku"
                  className="border border-outline rounded-input px-3 py-2 font-body text-body-md text-on-surface bg-surface"
                />
              </label>
              <p className="font-body text-body-xs text-on-surface-variant">Nomor yang diketik akan tercetak pada bagian No : surat PDF saat diterbitkan.</p>
            </div>
            <div className="p-4 bg-background flex-1 overflow-auto min-h-[420px]">
              {previewLoading && <p className="font-body text-body-md text-on-surface-variant">Memuat pratinjau surat...</p>}
              {previewUrl && !previewLoading && (
                <iframe title="Pratinjau Surat Bebas Pustaka" src={previewUrl} className="w-full h-[65vh] rounded border border-outline bg-white" />
              )}
            </div>
            <div className="px-6 py-4 border-t border-outline flex justify-end gap-3 bg-surface-subtle">
              <Button type="button" variant="outline" onClick={closeIssue} disabled={acting}>Batal</Button>
              <Button type="button" onClick={doIssue} disabled={acting || !issueNumber.trim()}>
                {acting ? "Menerbitkan..." : "Terbitkan & Kirim ke Mahasiswa"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {issuanceMode && viewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/40 backdrop-blur-sm animate-surface-enter" role="dialog" aria-modal="true" aria-label="Surat Bebas Pustaka">
          <div className="bg-surface w-full max-w-4xl max-h-[92vh] rounded-card shadow-xl border border-outline overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-outline flex items-center justify-between gap-4">
              <div>
                <h3 className="font-headline text-title-lg text-on-surface">Surat Bebas Pustaka</h3>
                <p className="font-body text-body-sm text-on-surface-variant">{viewTarget.letter_number || viewTarget.reference_number}</p>
              </div>
              <Button variant="outline" onClick={() => downloadLetter(viewTarget)}>Unduh Surat</Button>
            </div>
            <div className="p-4 bg-background flex-1 overflow-auto">
              {viewUrl && <iframe title="Surat Bebas Pustaka" src={viewUrl} className="w-full h-[65vh] rounded border border-outline bg-white" />}
            </div>
            <div className="px-6 py-4 border-t border-outline flex justify-end bg-surface-subtle">
              <Button type="button" variant="outline" onClick={closeView}>Tutup</Button>
            </div>
          </div>
        </div>
      )}

      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/40 backdrop-blur-sm animate-surface-enter" role="dialog" aria-modal="true" aria-label="Batalkan Pengajuan">
          <div className="bg-surface w-full max-w-md rounded-card shadow-xl border border-outline overflow-hidden">
            <div className="px-6 py-5">
              <h3 className="font-headline text-title-lg text-on-surface">Batalkan Bebas Pustaka</h3>
              <p className="mt-2 font-body text-body-md text-on-surface-variant">
                Batalkan pengajuan {cancelTarget.reference_number || ""} atas nama {cancelTarget.student_name || "mahasiswa"}?
              </p>
              {cancelTarget.status === "Issued" && (
                <p className="mt-2 font-body text-body-sm text-danger">Surat yang sudah diterbitkan akan dibatalkan dan kode verifikasinya tidak berlaku lagi.</p>
              )}
              <textarea
                className="mt-4 w-full border border-outline rounded-input px-3 py-2 font-body text-body-md text-on-surface bg-surface"
                rows={3}
                value={cancelNotes}
                onChange={(e) => setCancelNotes(e.target.value)}
                placeholder="Catatan pembatalan (opsional)"
              />
            </div>
            <div className="px-6 py-4 border-t border-outline flex justify-end gap-3 bg-surface-subtle">
              <Button type="button" variant="outline" onClick={() => { setCancelTarget(null); setCancelNotes(""); }} disabled={acting}>Batal</Button>
              <Button type="button" variant="danger" onClick={doCancel} disabled={acting}>{acting ? "Memproses..." : "Batalkan Pengajuan"}</Button>
            </div>
          </div>
        </div>
      )}

      {!issuanceMode && rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/40 backdrop-blur-sm animate-surface-enter" role="dialog" aria-modal="true" aria-label="Tolak Pengajuan">
          <div className="bg-surface w-full max-w-md rounded-card shadow-xl border border-outline overflow-hidden">
            <div className="px-6 py-5">
              <h3 className="font-headline text-title-lg text-on-surface">Tolak Pengajuan</h3>
              <p className="mt-2 font-body text-body-md text-on-surface-variant">
                Berikan alasan penolakan untuk {rejectTarget.reference_number || "pengajuan ini"}.
              </p>
              <textarea
                className="mt-4 w-full border border-outline rounded-input px-3 py-2 font-body text-body-md text-on-surface bg-surface"
                rows={3}
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                placeholder="Alasan penolakan"
              />
            </div>
            <div className="px-6 py-4 border-t border-outline flex justify-end gap-3 bg-surface-subtle">
              <Button type="button" variant="outline" onClick={() => { setRejectTarget(null); setRejectNotes(""); }} disabled={acting}>Batal</Button>
              <Button type="button" variant="danger" onClick={doReject} disabled={acting}>{acting ? "Memproses..." : "Tolak Pengajuan"}</Button>
            </div>
          </div>
        </div>
      )}
      {documentPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-background/40 p-4" role="dialog" aria-modal="true" aria-label="Pratinjau Dokumen Pendukung">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-card border border-outline bg-surface shadow-xl">
            <div className="flex items-center justify-between gap-4 border-b border-outline px-6 py-4">
              <h2 className="font-headline text-title-lg text-on-surface">{documentPreview.name}</h2>
              <Button variant="outline" onClick={closeDocumentPreview}>Tutup</Button>
            </div>
            <iframe title={`Pratinjau ${documentPreview.name}`} src={documentPreview.url} className="min-h-[65vh] w-full bg-white" />
          </div>
        </div>
      )}
    </div>
  );
}
