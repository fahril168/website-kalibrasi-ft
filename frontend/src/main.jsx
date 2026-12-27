import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { PublicLayout } from "./layouts/PublicLayout";
import { PublicSiteLayout } from "./layouts/PublicSiteLayout";
import { DashboardLayout } from "./layouts/DashboardLayout";
import AppRoute from "./components/AppRoute";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import PublicPortal from "./pages/PublicPortal";
import BookCatalog from "./pages/BookCatalog";
import BookDetail from "./pages/BookDetail";
import AboutLibrary from "./pages/AboutLibrary";
import ManageBooks from "./pages/ManageBooks";
import BookForm from "./pages/BookForm";
import AdminBookDetail from "./pages/AdminBookDetail";
import ManageCopies from "./pages/ManageCopies";
import ManageCategories from "./pages/ManageCategories";
import DigitalCollectionList from "./pages/DigitalCollectionList";
import DigitalCollectionDetail from "./pages/DigitalCollectionDetail";
import RepositoryList from "./pages/RepositoryList";
import RepositoryDetail from "./pages/RepositoryDetail";
import ManageDigitalCollections from "./pages/ManageDigitalCollections";
import DigitalCollectionForm from "./pages/DigitalCollectionForm";
import ManageRepositories from "./pages/ManageRepositories";
import RepositoryForm from "./pages/RepositoryForm";
import Clearances from "./pages/Clearances";
import ClearanceApplication from "./pages/ClearanceApplication";
import StaffClearances from "./pages/StaffClearances";
import PublicClearanceVerify from "./pages/PublicClearanceVerify";
import Notifications from "./pages/Notifications";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminPasswordResetRequests from "./pages/AdminPasswordResetRequests";
import AdminRoles from "./pages/AdminRoles";
import AdminData from "./pages/AdminData";
import DashboardAnalytics from "./pages/DashboardAnalytics";
import LeadershipAnalytics from "./pages/LeadershipAnalytics";
import AdminAuditLog from "./pages/AdminAuditLog";
import AdminMasterData from "./pages/AdminMasterData";
import AdminUserForm from "./pages/AdminUserForm";
import AdminStudyPrograms from "./pages/AdminStudyPrograms";
import StaffDashboard from "./pages/StaffDashboard";
import AdminSettings from "./pages/AdminSettings";
import { getMenu } from "./menu";
import { EmptyState } from "./components/ui";
import { ArrowLeft, Sparkles, Wrench } from "lucide-react";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function PlaceholderModule({ title }) {
  return (
    <>
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">{title}</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Modul {title} terintegrasi dalam arsitektur KALIBRASI FT.
        </p>
      </div>
      <EmptyState
        icon={Wrench}
        title={`Modul ${title}`}
        description="Fitur dan halaman untuk modul ini disiapkan pada tahap pengembangan berikutnya sesuai spesifikasi sistem."
      />
    </>
  );
}

function StageTwoModule({ title }) {
  return (
    <section className="animate-surface-enter">
      <nav className="mb-5 flex items-center gap-2 font-body text-body-sm text-on-surface-variant" aria-label="Breadcrumb">
        <span>Modul</span>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-on-surface">{title}</span>
      </nav>

      <div className="relative isolate overflow-hidden rounded-card border border-outline bg-gradient-to-br from-surface via-surface to-primary-container/60 shadow-sm">
        <div aria-hidden="true" className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-secondary-container/70 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-accent-container/60 blur-3xl" />

        <div className="relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.15fr_.85fr] lg:gap-12">
          <div className="flex flex-col items-start">
            <span className="inline-flex items-center gap-2 rounded-full border border-secondary/20 bg-secondary-container px-3 py-1.5 font-label text-label-sm text-on-secondary-container">
              <Wrench className="h-4 w-4" />
              Tahap pengembangan
            </span>
            <h1 className="mt-5 font-headline text-headline-lg text-on-surface sm:text-[34px] sm:leading-[42px]">
              {title}
            </h1>
            <p className="mt-3 max-w-xl font-headline text-title-lg text-primary">
              Menu ini masih dalam tahap pengembangan
            </p>
            <p className="mt-3 max-w-xl font-body text-body-md leading-relaxed text-on-surface-variant">
              Halaman dan alur layanan sedang disiapkan agar dapat digunakan dengan baik di KALIBRASI FT.
            </p>

            <Link
              to="/dashboard"
              className="mt-7 inline-flex items-center gap-2 rounded-button bg-primary px-4 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Dashboard
            </Link>
          </div>

          <div className="relative mx-auto flex aspect-square w-full max-w-[320px] items-center justify-center">
            <div aria-hidden="true" className="absolute inset-3 rounded-full border border-dashed border-secondary/30" />
            <div aria-hidden="true" className="absolute inset-9 rounded-full border border-outline" />
            <div className="relative w-full max-w-[250px] rounded-card border border-outline bg-surface/95 p-6 text-center shadow-lg backdrop-blur">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-md shadow-primary/20">
                <Wrench className="h-7 w-7" />
              </div>
              <p className="mt-5 font-label text-label-sm uppercase tracking-[0.16em] text-on-surface-variant">
                KALIBRASI FT
              </p>
              <p className="mt-1 font-headline text-headline-md text-primary">Tahap 02</p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent-container px-3 py-1.5 font-label text-label-sm text-on-accent-container">
                <span className="h-2 w-2 rounded-full bg-accent" />
                Dalam persiapan
              </div>
            </div>
            <div className="absolute right-0 top-8 flex h-12 w-12 items-center justify-center rounded-2xl border border-outline bg-surface text-secondary shadow-md animate-float-slow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="absolute bottom-8 left-0 flex h-12 w-12 items-center justify-center rounded-2xl border border-outline bg-surface text-accent shadow-md animate-float-slow">
              <span className="font-headline text-title-lg">02</span>
            </div>
          </div>
        </div>

        <div className="relative flex flex-col gap-2 border-t border-outline bg-surface/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <p className="font-body text-body-sm text-on-surface-variant">
            Terima kasih telah menunggu pembaruan layanan ini.
          </p>
          <span className="inline-flex items-center gap-2 font-label text-label-sm text-on-surface-variant">
            <Sparkles className="h-4 w-4 text-secondary" />
            Layanan Perpustakaan Fakultas Teknik
          </span>
        </div>
      </div>
    </section>
  );
}

function RoleRoutes() {
  const { user } = useAuth();
  if (!user) return null;
  const items = getMenu(user.role);

  return (
    <Routes>
      {items.map(({ path, label }) => (
        <Route
          key={path}
          path={path}
          element={
            path === "/dashboard" ? (
              user.role === "admin" ? <AdminDashboard /> : user.role === "pimpinan" ? <LeadershipAnalytics view="executive" /> : user.role === "pustakawan" ? <StaffDashboard /> : <Dashboard />
            ) : path === "/profil" ? (
              <Profile />
            ) : path === "/cari-referensi" ? (
              <BookCatalog studentView />
            ) : path === "/manajemen-buku" ? (
              <ManageBooks />
            ) : path === "/manajemen-eksemplar" ? (
              <ManageCopies />
            ) : path === "/kategori-koleksi" ? (
              <ManageCategories />
            ) : path === "/manajemen-koleksi-digital" ? (
              <ManageDigitalCollections />
            ) : path === "/manajemen-repositori" ? (
              <ManageRepositories />
            ) : [
              "/peminjaman-saya",
              "/riwayat-peminjaman",
              "/peminjaman-masuk",
              "/pengembalian",
              "/riwayat-transaksi",
              "/konsultasi-pustakawan",
              "/konsultasi-masuk",
              "/analitik-peminjaman",
            ].includes(path) ? (
              <StageTwoModule title={label} />
            ) : path === "/bebas-pustaka" ? (
              user.role === "mahasiswa" ? <Clearances /> : <StaffClearances />
            ) : path === "/penerbitan-surat" ? (
              <StaffClearances mode="issuance" />
            ) : path === "/notifikasi" ? (
              <Notifications />
            ) : path === "/manajemen-pengguna" ? (
              <AdminUsers />
            ) : path === "/permintaan-reset-password" ? (
              <AdminPasswordResetRequests />
            ) : path === "/tambah-edit-pengguna" ? (
              <AdminUserForm />
            ) : path === "/role-permission" ? (
              <AdminRoles />
            ) : path === "/program-studi" ? (
              <AdminStudyPrograms />
            ) : path === "/master-data" ? (
              <AdminMasterData />
            ) : path === "/audit-log" ? (
              <AdminAuditLog />
            ) : path === "/pengaturan-sistem" ? (
              <AdminSettings />
            ) : path === "/laporan" ? (
              <DashboardAnalytics />
            ) : path === "/executive-dashboard" ? (
              <LeadershipAnalytics view="executive" />
            ) : path === "/analitik-koleksi" ? (
              <LeadershipAnalytics view="collections" />
            ) : path === "/analitik-digital" ? (
              <LeadershipAnalytics view="digital" />
            ) : path === "/analitik-bebas-pustaka" ? (
              <LeadershipAnalytics view="clearances" />
            ) : path === "/kepuasan-pengguna" ? (
              <LeadershipAnalytics view="satisfaction" />
            ) : (
              <PlaceholderModule title={label} />
            )
          }
        />
      ))}
      <Route path="/manajemen-buku/tambah" element={<BookForm />} />
      <Route path="/manajemen-buku/:bookId/edit" element={<BookForm />} />
      <Route path="/manajemen-buku/:bookId" element={<AdminBookDetail />} />
      <Route path="/manajemen-koleksi-digital/tambah" element={<DigitalCollectionForm />} />
      <Route path="/manajemen-koleksi-digital/:id/edit" element={<DigitalCollectionForm />} />
      <Route path="/manajemen-repositori/tambah" element={<RepositoryForm />} />
      <Route path="/manajemen-repositori/:id/edit" element={<RepositoryForm />} />
      <Route path="/peminjaman-saya/:loanId" element={<StageTwoModule title="Peminjaman Saya" />} />
      <Route path="/peminjaman-masuk/:loanId" element={<StageTwoModule title="Peminjaman Masuk" />} />
      <Route path="/bebas-pustaka/pengajuan" element={<ClearanceApplication />} />
      <Route path="/konsultasi-pustakawan/:ticketId" element={<StageTwoModule title="Konsultasi Pustakawan" />} />
      <Route path="/konsultasi-masuk/:ticketId" element={<StageTwoModule title="Konsultasi Masuk" />} />
      <Route path="/tambah-edit-pengguna/:id" element={<AdminUserForm />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<PublicSiteLayout />}>
              <Route path="/" element={<PublicPortal />} />
              <Route path="/katalog-buku" element={<BookCatalog />} />
              <Route path="/buku/:id" element={<BookDetail />} />
              <Route path="/koleksi-digital" element={<DigitalCollectionList />} />
              <Route path="/koleksi-digital/:id" element={<DigitalCollectionDetail />} />
              <Route path="/repositori-karya-ilmiah" element={<RepositoryList />} />
              <Route path="/repositori-karya-ilmiah/:id" element={<RepositoryDetail />} />
              <Route path="/tentang-perpustakaan" element={<AboutLibrary />} />
            </Route>
            <Route element={<PublicLayout />}>
              <Route path="/login" element={<LoginRedirect />} />
              <Route path="/lupa-password" element={<ForgotPassword />} />
              <Route path="/verifikasi-surat" element={<PublicClearanceVerify />} />
              <Route path="/verifikasi-surat/:code" element={<PublicClearanceVerify />} />
            </Route>
            <Route
              element={
                <AppRoute>
                  <DashboardLayout />
                </AppRoute>
              }
            >
              <Route path="/*" element={<RoleRoutes />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function LoginRedirect() {
  const { user } = useAuth();
  if (user === undefined) return <p className="p-6">Memuat…</p>;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Login />;
}

createRoot(document.getElementById("root")).render(<App />);
