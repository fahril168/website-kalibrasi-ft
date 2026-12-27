import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getMenu, ROLE_LABELS } from "../menu";
import { Badge, Card } from "../components/ui";

export default function Dashboard() {
  const { user } = useAuth();
  const items = getMenu(user.role).filter((i) => i.path !== "/dashboard" && i.path !== "/profil");

  return (
    <>
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">{ROLE_LABELS[user.role]}</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Selamat datang, {user.name}. Akses menu di samping sesuai peran Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="font-label text-label-md text-on-surface-variant">Peran</p>
          <p className="font-headline text-title-lg text-on-surface mt-1">{ROLE_LABELS[user.role]}</p>
        </Card>
        <Card className="p-5">
          <p className="font-label text-label-md text-on-surface-variant">Email Institusi</p>
          <p className="font-mono text-mono-md text-primary mt-1 truncate">{user.email}</p>
        </Card>
        <Card className="p-5">
          <p className="font-label text-label-md text-on-surface-variant">Telepon</p>
          <p className="font-body text-body-lg text-on-surface mt-1">{user.phone || "Belum diisi"}</p>
        </Card>
        <Card className="p-5">
          <p className="font-label text-label-md text-on-surface-variant">Status Akun</p>
          <div className="mt-1"><Badge variant="success">Aktif</Badge></div>
        </Card>
      </div>

      <div>
        <h2 className="font-headline text-title-lg text-on-surface mb-3">Menu Cepat</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map(({ label, path, icon: Icon }) => (
            <Link key={path} to={path} className="group bg-surface border border-outline rounded-card p-4 flex items-center gap-3 hover:border-secondary transition-colors">
              <div className="w-9 h-9 rounded-button bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <span className="font-label text-label-lg text-on-surface group-hover:text-primary truncate flex-1">{label}</span>
              <ArrowRight className="w-4 h-4 text-on-surface-variant group-hover:text-secondary shrink-0" />
            </Link>
          ))}
        </div>
      </div>

      <div className="flex justify-start">
        <Link
          to="/profil"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-button border border-outline-strong bg-surface text-primary hover:bg-surface-subtle font-label text-label-lg"
        >
          Kelola Profil Anda
        </Link>
      </div>
    </>
  );
}
