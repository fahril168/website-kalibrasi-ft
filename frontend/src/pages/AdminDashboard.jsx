import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, Building2, GraduationCap, Users } from "lucide-react";
import { api } from "../api";
import { ButtonLink, Card } from "../components/ui";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get("/admin/users"),
      api.get("/admin/study-programs"),
      api.get("/admin/server-status"),
    ])
      .then(([usersResult, programsResult, statusResult]) => {
        setUsers(usersResult.data.items || []);
        setPrograms(programsResult.data.items || []);
        setStatus(statusResult.data);
      })
      .catch((requestError) => {
        setError(requestError.response?.data?.detail || "Data dashboard admin tidak dapat dimuat.");
      });
  }, []);

  const activeUsers = users.filter((user) => user.is_active).length;
  const mahasiswa = users.filter((user) => user.role === "mahasiswa").length;
  const programNames = Object.fromEntries(programs.map((program) => [program.id, program.name]));
  const recentUsers = [...users].reverse().slice(0, 8);
  const kpis = [
    { label: "Total Pengguna", value: users.length, icon: Users, tone: "bg-secondary-container text-on-secondary-container" },
    { label: "Mahasiswa Terdaftar", value: mahasiswa, icon: GraduationCap, tone: "bg-accent-container" },
    { label: "Pengguna Aktif", value: activeUsers, icon: Activity, tone: "bg-primary-container text-on-primary-container" },
    { label: "Program Studi", value: programs.length, icon: Building2, tone: "bg-warning-container" },
  ];

  if (error) {
    return <Card><p role="alert" className="text-danger font-body text-body-md">{error}</p></Card>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Dashboard Admin</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Ikhtisar pengguna, program studi, dan status layanan KALIBRASI FT.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink to="/tambah-edit-pengguna">Tambah Pengguna</ButtonLink>
          <ButtonLink to="/audit-log" variant="outline">Lihat Audit Log</ButtonLink>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="flex flex-col gap-2 p-5">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-variant">{label}</span>
              <span className={`flex h-9 w-9 items-center justify-center rounded-button ${tone}`}><Icon className="h-4 w-4" /></span>
            </div>
            <p className="font-headline text-headline-md tabular-nums text-on-surface">{value}</p>
          </Card>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="overflow-hidden p-0 lg:col-span-8">
          <div className="flex items-center justify-between gap-4 border-b border-outline p-5">
            <div>
              <h2 className="font-headline text-title-lg text-on-surface">Pengguna Terdaftar Terbaru</h2>
              <p className="font-body text-body-sm text-on-surface-variant">Data pengguna terbaru dari basis data.</p>
            </div>
            <Link to="/manajemen-pengguna" className="shrink-0 font-label text-label-md text-primary hover:underline">Kelola Pengguna</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline bg-surface-subtle">
                <tr>
                  <th className="px-5 py-3 font-label text-label-md">Nama &amp; NIM/NIP</th>
                  <th className="px-5 py-3 font-label text-label-md">Peran</th>
                  <th className="px-5 py-3 font-label text-label-md">Program Studi</th>
                  <th className="px-5 py-3 font-label text-label-md">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {recentUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-surface-subtle">
                    <td className="px-5 py-3.5 font-body text-body-sm text-on-surface">{user.name}<br /><span className="font-mono text-on-surface-variant">{user.student_number || "-"}</span></td>
                    <td className="px-5 py-3.5 font-body text-body-sm">{user.role}</td>
                    <td className="px-5 py-3.5 font-body text-body-sm text-on-surface-variant">{programNames[user.study_program_id] || "-"}</td>
                    <td className="px-5 py-3.5"><span className={`rounded-full px-2.5 py-1 font-label text-label-sm ${user.is_active ? "bg-success-container text-on-success-container" : "bg-danger-container text-on-danger-container"}`}>{user.is_active ? "Aktif" : "Nonaktif"}</span></td>
                  </tr>
                ))}
                {recentUsers.length === 0 && (
                  <tr><td colSpan="4" className="px-5 py-6 text-center font-body text-body-sm text-on-surface-variant">Belum ada data pengguna.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="h-fit p-5 lg:col-span-4">
          <h2 className="font-headline text-title-lg text-on-surface">Status Sistem</h2>
          {status ? (
            <div className="mt-4 space-y-3 font-body text-body-sm text-on-surface-variant">
              <p>Database: <b className="text-on-surface">{status.database}</b></p>
              <p>Uptime: <b className="text-on-surface">{status.uptime_seconds} detik</b></p>
              <p>Waktu server: <b className="text-on-surface">{status.server_time}</b></p>
            </div>
          ) : (
            <p className="mt-4 font-body text-body-sm text-on-surface-variant">Data status tidak dapat diukur.</p>
          )}
          <div className="mt-5 grid gap-2">
            <Link to="/manajemen-pengguna" className="rounded-button border border-outline px-4 py-2.5 text-center font-label text-label-md text-primary">Kelola Pengguna</Link>
            <Link to="/pengaturan-sistem" className="rounded-button border border-outline px-4 py-2.5 text-center font-label text-label-md text-primary">Kelola Pengaturan Sistem</Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
