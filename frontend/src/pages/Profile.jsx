import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { api, save } from "../api";
import { useAuth } from "../context/AuthContext";
import { ROLE_LABELS } from "../menu";
import { Badge, Button, Card, Input, Toast } from "../components/ui";

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const { data: profile } = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await api.get("/auth/me")).data,
    initialData: user,
  });
  const { data: studyProgramsData } = useQuery({
    queryKey: ["public-study-programs"],
    queryFn: async () => (await api.get("/public/study-programs", { params: { page: 1, limit: 100 } })).data,
    enabled: user?.role === "mahasiswa",
  });
  const studyPrograms = studyProgramsData?.items || [];

  const [name, setName] = useState(profile?.name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [address, setAddress] = useState(profile?.address || "");
  const [studyProgramId, setStudyProgramId] = useState(profile?.study_program?.id ? String(profile.study_program.id) : "");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [toast, setToast] = useState(null);
  const [pwdError, setPwdError] = useState("");

  useEffect(() => {
    if (!profile) return;
    setName(profile.name || "");
    setPhone(profile.phone || "");
    setAddress(profile.address || "");
    setStudyProgramId(profile.study_program?.id ? String(profile.study_program.id) : "");
  }, [profile]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const profileMutation = useMutation({
    mutationFn: (payload) => api.put("/auth/profile", payload),
    onSuccess: async ({ data }) => {
      queryClient.setQueryData(["me"], data);
      await refreshUser();
      setToast({ message: "Perubahan profil berhasil disimpan.", variant: "success" });
    },
    onError: () => setToast({ message: "Gagal menyimpan profil.", variant: "error" }),
  });

  const passwordMutation = useMutation({
    mutationFn: (payload) => api.put("/auth/password", payload),
    onSuccess: async ({ data }) => {
      save(data);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwdError("");
      await refreshUser();
      queryClient.setQueryData(["me"], data.user);
      setToast({ message: "Kata sandi akun berhasil diperbarui.", variant: "success" });
    },
    onError: (err) =>
      setPwdError(err.response?.data?.detail || "Gagal memperbarui kata sandi."),
  });

  function saveProfile(e) {
    e.preventDefault();
    const payload = { name: name.trim(), phone: phone.trim(), address: address.trim() };
    if (user?.role === "mahasiswa" && studyProgramId) payload.study_program_id = Number(studyProgramId);
    profileMutation.mutate(payload);
  }

  function savePassword(e) {
    e.preventDefault();
    setPwdError("");
    if (newPassword.length < 8) return setPwdError("Kata sandi baru minimal 8 karakter.");
    if (newPassword !== confirmPassword) return setPwdError("Konfirmasi kata sandi baru tidak cocok.");
    passwordMutation.mutate({ old_password: oldPassword, new_password: newPassword });
  }

  const initials = (profile?.name || "U")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <>
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Profil</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Kelola informasi kontak, alamat, dan keamanan akun KALIBRASI FT Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-4 flex flex-col items-center text-center gap-4">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-headline-lg">
            {initials}
          </div>
          <div>
            <h2 className="font-headline text-title-lg text-on-surface">{profile?.name}</h2>
            {profile?.student_number && (
              <p className="font-mono text-mono-md text-primary mt-0.5">{profile.student_number}</p>
            )}
            <p className="font-body text-body-sm text-on-surface-variant mt-1">{ROLE_LABELS[profile?.role]}</p>
          </div>
          <Badge variant="success">Akun Aktif</Badge>

          <div className="w-full pt-4 border-t border-outline flex flex-col gap-2.5 text-left text-body-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-on-surface-variant">Program Studi</span>
              <span className="font-medium text-on-surface text-right">{profile?.study_program?.name || "—"}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-on-surface-variant">Fakultas</span>
              <span className="font-medium text-on-surface">Fakultas Teknik</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-on-surface-variant">Email</span>
              <span className="font-medium text-on-surface truncate">{profile?.email}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-on-surface-variant">Telepon</span>
              <span className="font-medium text-on-surface truncate">{profile?.phone || "—"}</span>
            </div>
          </div>
        </Card>

        <div className="lg:col-span-8 flex flex-col gap-6">
          <Card className="flex flex-col gap-5">
            <h2 className="font-headline text-title-lg text-on-surface">Informasi Akun &amp; Kontak</h2>
            <form onSubmit={saveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Nama Lengkap" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={120} />
              <Input label="Email" value={profile?.email || ""} readOnly className="bg-surface-subtle text-on-surface-variant" />
              <Input label="NIM" value={profile?.student_number || "—"} readOnly className="bg-surface-subtle text-on-surface-variant font-mono text-mono-md" />
              {user?.role === "mahasiswa" ? (
                profile?.student_number ? (
                  <div className="flex flex-col gap-1.5">
                    <Input label="Program Studi" value={profile?.study_program?.name || "Belum terdeteksi dari NIM"} readOnly className="bg-surface-subtle text-on-surface-variant" />
                    <p className="font-body text-body-xs text-on-surface-variant">Program studi ditentukan otomatis dari kode NIM.</p>
                  </div>
                ) : (
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-on-surface">Program Studi</span>
                    <select
                      value={studyProgramId}
                      onChange={(e) => setStudyProgramId(e.target.value)}
                      className="w-full border border-outline rounded-input px-3 py-2.5 font-body text-body-md text-on-surface bg-surface"
                    >
                      <option value="">Pilih program studi</option>
                      {studyPrograms.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    <p className="font-body text-body-xs text-on-surface-variant">Pilih program studi jika NIM belum tersedia.</p>
                  </label>
                )
              ) : (
                <Input label="Program Studi / Unit" value={profile?.study_program?.name || "—"} readOnly className="bg-surface-subtle text-on-surface-variant" />
              )}
              <Input label="Nomor Telepon / WhatsApp" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} placeholder="0812-4567-8910" />
              <div className="sm:col-span-2">
                <Input label="Alamat Domisili" value={address} onChange={(e) => setAddress(e.target.value)} maxLength={255} placeholder="Jl. HEA Mokodompit No. 42, Kendari" />
              </div>
              <div className="sm:col-span-2 flex justify-end pt-2">
                <Button type="submit" disabled={profileMutation.isPending}>
                  {profileMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </Card>

          <Card className="flex flex-col gap-5">
            <h2 className="font-headline text-title-lg text-on-surface">Pengaturan Kata Sandi</h2>
            {pwdError && (
              <div role="alert" className="p-3.5 rounded-input bg-danger-container text-on-danger-container flex items-center gap-2 font-body text-body-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pwdError}</span>
              </div>
            )}
            <form onSubmit={savePassword} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Input
                  label="Kata Sandi Saat Ini"
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Masukkan kata sandi saat ini"
                  required
                />
              </div>
              <Input
                label="Kata Sandi Baru"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                required
              />
              <Input
                label="Konfirmasi Kata Sandi Baru"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi baru"
                required
              />
              <div className="sm:col-span-2 flex justify-end pt-2">
                <Button type="submit" variant="outline" disabled={passwordMutation.isPending}>
                  {passwordMutation.isPending ? "Memperbarui..." : "Perbarui Kata Sandi"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
}
