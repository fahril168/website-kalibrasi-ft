import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { api } from "../api";
import { Button, Card, ConfirmDialog } from "../components/ui";

const roleLabel = {
  mahasiswa: "Mahasiswa",
  pustakawan: "Pustakawan",
  admin: "Administrator",
  pimpinan: "Pimpinan",
};

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function AdminPasswordResetRequests() {
  const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const queryClient = useQueryClient();
  const requests = useQuery({
    queryKey: ["admin-password-reset-requests", page],
    queryFn: async () => (await api.get("/admin/password-reset-requests", {
      params: { page, limit: 10, status: "pending" },
    })).data,
  });

  const resolveRequest = useMutation({
    mutationFn: async ({ id, decision }) => (
      await api.post(`/admin/password-reset-requests/${id}/${decision}`)
    ).data,
    onSuccess: async (_data, variables) => {
      setError("");
      setNotice(
        variables.decision === "approve"
          ? "Permintaan disetujui. Password sudah diatur ke password default."
          : "Permintaan reset ditolak.",
      );
      setConfirm(null);
      if (page > 1 && requests.data?.items.length === 1) {
        setPage((value) => value - 1);
      }
      await queryClient.invalidateQueries({ queryKey: ["admin-password-reset-requests"] });
    },
    onError: (failure) => {
      setError(failure.response?.data?.detail || "Permintaan gagal diproses.");
    },
  });

  function askToResolve(item, decision) {
    const approving = decision === "approve";
    setError("");
    setNotice("");
    setConfirm({
      id: item.id,
      decision,
      title: approving ? "Setujui Reset Password" : "Tolak Permintaan Reset",
      message: approving
        ? `Password akun ${item.name} (${item.email}) akan diatur menjadi "password". Pastikan identitas pemohon sudah diverifikasi. Sesi aktif pengguna akan dicabut.`
        : `Tolak permintaan reset password dari ${item.name} (${item.email})? Password akun tidak akan berubah.`,
      confirmLabel: approving ? "Setujui & Reset" : "Tolak Permintaan",
      variant: approving ? "primary" : "danger",
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Permintaan Reset Password</h1>
        <p className="mt-1 font-body text-body-md text-on-surface-variant">
          Verifikasi identitas pemohon sebelum menyetujui reset password akun.
        </p>
      </div>

      {error && <p role="alert" className="rounded-card bg-danger-container p-4 text-on-danger-container">{error}</p>}
      {notice && <p role="status" className="rounded-card bg-success-container p-4 text-on-success-container">{notice}</p>}

      <Card className="overflow-hidden p-0">
        {requests.isLoading ? (
          <p className="p-5 font-body text-body-md text-on-surface-variant">Memuat permintaan...</p>
        ) : requests.isError ? (
          <p role="alert" className="p-5 font-body text-body-md text-danger">
            {requests.error?.response?.data?.detail || "Permintaan reset tidak dapat dimuat."}
          </p>
        ) : requests.data.items.length === 0 ? (
          <p className="p-5 font-body text-body-md text-on-surface-variant">Tidak ada permintaan reset yang menunggu.</p>
        ) : (
          <>
            <div className="border-b border-outline px-5 py-3 font-body text-body-sm text-on-surface-variant">
              {requests.data.total} permintaan menunggu
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-outline bg-surface-subtle">
                  <tr>
                    <th className="px-5 py-3 font-label text-label-sm">Pemohon</th>
                    <th className="px-5 py-3 font-label text-label-sm">Identitas</th>
                    <th className="px-5 py-3 font-label text-label-sm">Peran</th>
                    <th className="px-5 py-3 font-label text-label-sm">Tanggal</th>
                    <th className="px-5 py-3 text-right font-label text-label-sm">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {requests.data.items.map((item) => (
                    <tr key={item.id} className="hover:bg-surface-subtle">
                      <td className="px-5 py-4 font-body text-body-sm font-medium">{item.name}</td>
                      <td className="px-5 py-4 font-body text-body-sm">
                        {item.email}
                        {item.student_number && (
                          <span className="block font-mono text-body-xs text-on-surface-variant">{item.student_number}</span>
                        )}
                      </td>
                      <td className="px-5 py-4 font-body text-body-sm">{roleLabel[item.role] || item.role}</td>
                      <td className="whitespace-nowrap px-5 py-4 font-body text-body-sm text-on-surface-variant">
                        {formatDate(item.requested_at)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            className="px-3 py-2 text-label-sm"
                            onClick={() => askToResolve(item, "approve")}
                          >
                            <Check className="h-4 w-4" /> Setujui
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            className="px-3 py-2 text-label-sm text-danger"
                            onClick={() => askToResolve(item, "reject")}
                          >
                            <X className="h-4 w-4" /> Tolak
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {requests.data.pages > 1 && (
              <div className="flex items-center justify-end gap-3 border-t border-outline p-4">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => value - 1)}
                  className="rounded-button border border-outline px-3 py-2 disabled:opacity-50"
                >
                  Sebelumnya
                </button>
                <span className="font-body text-body-sm">{page} / {requests.data.pages}</span>
                <button
                  type="button"
                  disabled={page >= requests.data.pages}
                  onClick={() => setPage((value) => value + 1)}
                  className="rounded-button border border-outline px-3 py-2 disabled:opacity-50"
                >
                  Berikutnya
                </button>
              </div>
            )}
          </>
        )}
      </Card>

      <ConfirmDialog
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => resolveRequest.mutate({
          id: confirm.id,
          decision: confirm.decision,
        })}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.confirmLabel}
        variant={confirm?.variant}
        loading={resolveRequest.isPending}
      />
    </div>
  );
}
