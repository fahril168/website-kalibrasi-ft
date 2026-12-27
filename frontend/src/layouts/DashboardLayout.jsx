import React, { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen, Menu, X, LogOut, Bell } from "lucide-react";
import { getMenu, ROLE_LABELS } from "../menu";
import { useAuth } from "../context/AuthContext";
import { ConfirmDialog } from "../components/ui";

const menuFor = (role) => getMenu(role);

function MenuNavigation({ role, onNavigate, collapsed = false }) {
  const items = menuFor(role);
  return (
    <nav className="p-3 flex flex-col gap-1 flex-1 overflow-y-auto" aria-label={`Menu ${ROLE_LABELS[role]}`}>
      {items.map(({ section, label, path, icon: Icon, badge }, index) => {
        const startsSection = section && section !== items[index - 1]?.section;
        return (
          <React.Fragment key={path}>
            {startsSection && (collapsed ? (
              index > 0 && <div className="my-1 border-t border-outline" aria-hidden="true" />
            ) : (
              <p className={`${index === 0 ? "" : "mt-4"} mb-1 px-3 font-label text-label-sm uppercase tracking-wide text-on-surface-variant`}>
                {section}
              </p>
            ))}
            <NavLink
              to={path}
              end
              onClick={onNavigate}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-button font-label text-label-lg transition-colors duration-150 ${
                  collapsed ? "justify-center" : ""
                } ${
                  isActive
                    ? "bg-secondary-container text-on-secondary-container font-semibold"
                    : "text-on-surface-variant hover:bg-surface-subtle hover:text-on-surface"
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate flex-1">{label}</span>}
              {!collapsed && badge && (
                <span className="px-2 py-0.5 rounded-full bg-danger-container text-on-danger-container font-label text-label-sm">
                  {badge}
                </span>
              )}
            </NavLink>
          </React.Fragment>
        );
      })}
    </nav>
  );
}

function SidebarContent({ role, onNavigate }) {
  return (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 border-b border-outline flex items-center gap-2.5 shrink-0">
        <div className="w-8 h-8 rounded-button bg-surface p-1 flex items-center justify-center shrink-0 overflow-hidden">
          <img src="/uho-logo.png" alt="UHO" className="w-full h-full object-contain" />
        </div>
        <div className="leading-tight min-w-0">
          <span className="font-headline text-title-md text-primary block truncate">KALIBRASI FT</span>
          <span className="font-label text-label-sm text-on-surface-variant block truncate">{ROLE_LABELS[role]}</span>
        </div>
      </div>
      <MenuNavigation role={role} onNavigate={onNavigate} />
    </div>
  );
}

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const items = menuFor(user.role);
  const current = items.find((i) =>
    i.path === location.pathname || location.pathname.startsWith(`${i.path}/`)
  ) || items[0];
  const initials = (user.name || "U")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-surface border-r border-outline sticky top-0 h-screen transition-all duration-150 ${
          collapsed ? "w-20" : "w-60"
        }`}
      >
        <div className="h-16 px-3 border-b border-outline flex items-center justify-between shrink-0">
          {!collapsed ? (
            <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-button bg-surface p-1 flex items-center justify-center shrink-0 overflow-hidden">
                <img src="/uho-logo.png" alt="UHO" className="w-full h-full object-contain" />
              </div>
              <span className="font-headline text-title-md text-primary truncate">KALIBRASI FT</span>
            </Link>
          ) : (
            <Link to="/dashboard" className="w-8 h-8 rounded-button bg-surface p-1 flex items-center justify-center mx-auto overflow-hidden">
              <img src="/uho-logo.png" alt="UHO" className="w-full h-full object-contain" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Buka sidebar" : "Lipat sidebar"}
            className="p-1.5 rounded-sm text-on-surface-variant hover:bg-surface-subtle hover:text-on-surface cursor-pointer"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>
        <MenuNavigation role={user.role} collapsed={collapsed} />
        <div className="p-4 border-t border-outline">
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            title={collapsed ? "Keluar" : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-button text-danger hover:bg-danger-container font-label text-label-lg cursor-pointer ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-on-background/40" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-64 max-w-[85vw] h-full bg-surface border-r border-outline flex flex-col shadow-xl animate-surface-enter">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              className="absolute top-4 right-3 z-10 p-1.5 rounded-sm text-on-surface-variant hover:bg-surface-subtle"
            >
              <X className="w-4 h-4" />
            </button>
            <SidebarContent role={user.role} onNavigate={() => setDrawerOpen(false)} />
            <div className="p-4 border-t border-outline">
              <button
                type="button"
                onClick={() => { setDrawerOpen(false); setConfirmLogout(true); }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-button text-danger hover:bg-danger-container font-label text-label-lg"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-surface border-b border-outline px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu"
              className="lg:hidden p-2 rounded-button text-on-surface-variant hover:bg-surface-subtle hover:text-on-surface"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-body-sm text-on-surface-variant min-w-0">
              <span className="shrink-0">{ROLE_LABELS[user.role]}</span>
              <span>/</span>
              <span className="text-on-surface font-medium truncate">{current.label}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {items.some((i) => i.path === "/notifikasi") && (
              <Link to="/notifikasi" aria-label="Notifikasi" className="relative p-2 rounded-button text-on-surface-variant hover:bg-surface-subtle hover:text-on-surface">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-danger" />
              </Link>
            )}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md shrink-0">
                {initials}
              </div>
              <div className="hidden sm:block leading-tight text-left min-w-0">
                <p className="font-label text-label-md text-on-surface truncate max-w-[180px]">{user.name}</p>
                <p className="font-body text-body-sm text-on-surface-variant">{ROLE_LABELS[user.role]}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-[1280px] w-full mx-auto flex flex-col gap-6">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        isOpen={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={handleLogout}
        title="Konfirmasi Keluar"
        message="Anda yakin ingin keluar dari akun ini?"
        confirmLabel="Keluar"
        cancelLabel="Batal"
        variant="danger"
      />
    </div>
  );
}
