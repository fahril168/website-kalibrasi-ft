import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { Button, Card, Input } from "../components/ui";
import { useAuth } from "../context/AuthContext";

export default function ClearanceApplication() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [purpose, setPurpose] = useState("Yudisium/Wisuda");
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/clearances", { purpose });
      for (const file of files) {
        const form = new FormData();
        form.append("file", file);
        await api.post(`/clearances/${data.id}/documents`, form);
      }
      await api.post(`/clearances/${data.id}/submit`);
      navigate("/bebas-pustaka");
    } catch (e) {
      setError(e.response?.data?.detail || "Pengajuan gagal");
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Pengajuan Bebas Pustaka</h1>
        <p className="font-body text-body-md text-on-surface-variant">Lengkapi data pengajuan surat keterangan bebas pustaka.</p>
      </div>
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Nama" value={user?.name || ""} readOnly className="bg-surface-subtle text-on-surface-variant" />
            <Input label="Stambuk / NIM" value={user?.student_number || ""} readOnly className="bg-surface-subtle text-on-surface-variant" />
            <Input label="Jurusan / Program Studi" value={user?.study_program?.name || ""} readOnly className="bg-surface-subtle text-on-surface-variant" />
            <Input label="Alamat" value={user?.address || ""} readOnly className="bg-surface-subtle text-on-surface-variant" />
          </div>
          <Input label="Keperluan" value={purpose} onChange={(e) => setPurpose(e.target.value)} required />
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface">Dokumen Pendukung (PDF/JPG/PNG)</label>
            <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFiles([...e.target.files])} className="field" />
          </div>
          {error && <p className="text-danger font-body text-body-sm">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => navigate("/bebas-pustaka")}>Batal</Button>
            <Button type="submit">Kirim Pengajuan</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
