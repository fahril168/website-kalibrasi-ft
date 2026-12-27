import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCheck,
  CheckCircle2,
  Clock3,
  FileCheck2,
  MessageSquare,
} from "lucide-react";
import { api } from "../api";
import { Card } from "../components/ui";

const CATEGORY_FILTERS = ["Semua", "Peminjaman", "Bebas Pustaka", "Konsultasi"];

const categoryFor = (notification) => {
  const type = (notification.type || "").toLowerCase();
  if (type.includes("clearance")) return "Bebas Pustaka";
  if (type.includes("consult")) return "Konsultasi";
  return "Peminjaman";
};

const iconFor = (notification) => {
  const category = categoryFor(notification);
  if (category === "Konsultasi") return MessageSquare;
  if (category === "Bebas Pustaka") return FileCheck2;
  if ((notification.type || "").includes("due")) return Clock3;
  if ((notification.type || "").includes("returned")) return CheckCircle2;
  return Clock3;
};

const formatRelative = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return "Baru saja";
  if (diffMinutes < 60) return `${diffMinutes} menit lalu`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return diffDays === 1 ? "Kemarin" : `${diffDays} hari lalu`;
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(date);
};

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    setError("");
    try {
      const { data } = await api.get("/notifications");
      setItems(data.items || []);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Notifikasi tidak dapat dimuat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  const filtered = useMemo(
    () => items.filter((item) => activeCategory === "Semua" || categoryFor(item) === activeCategory),
    [activeCategory, items]
  );

  const markAllRead = async () => {
    setError("");
    setNotice("");
    try {
      await api.patch("/notifications/read-all");
      setItems((current) => current.map((item) => ({ ...item, is_read: true })));
      setNotice("Semua notifikasi ditandai sudah dibaca.");
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Notifikasi gagal ditandai.");
    }
  };

  const openNotification = async (item) => {
    if (!item.is_read) {
      try {
        await api.patch(`/notifications/${item.id}/read`);
        setItems((current) => current.map((currentItem) =>
          currentItem.id === item.id ? { ...currentItem, is_read: true } : currentItem
        ));
      } catch {
        // Navigasi tetap dilanjutkan jika penanda dibaca gagal.
      }
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Notifikasi</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Pemberitahuan peminjaman, bebas pustaka, dan konsultasi pustakawan.
          </p>
        </div>
        <button type="button" onClick={markAllRead} className="inline-flex items-center gap-2 self-start rounded-button border border-outline-strong bg-surface px-4 py-2.5 font-label text-label-md text-primary hover:bg-surface-subtle">
          <CheckCheck className="h-4 w-4" /> Tandai Semua Sudah Dibaca
        </button>
      </div>

      {error && <p role="alert" className="rounded-card bg-danger-container p-4 text-on-danger-container">{error}</p>}
      {notice && <p role="status" className="rounded-card bg-success-container p-4 text-on-success-container">{notice}</p>}

      <div className="flex flex-wrap items-center gap-2">
        {CATEGORY_FILTERS.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setActiveCategory(category)}
            className={`rounded-full px-4 py-2 font-label text-label-sm ${
              activeCategory === category
                ? "bg-primary text-on-primary"
                : "border border-outline-strong bg-surface text-on-surface-variant"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {loading ? (
        <p>Memuat notifikasi…</p>
      ) : (
        <Card className="divide-y divide-outline overflow-hidden p-0">
          {filtered.map((item) => {
            const category = categoryFor(item);
            const Icon = iconFor(item);
            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-start sm:gap-4 ${item.is_read ? "" : "bg-secondary-container/25"}`}
              >
                <div className="flex min-w-0 items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex items-center gap-2">
                      {!item.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                      <span className="font-label text-label-sm text-primary">{category} · {item.type}</span>
                    </div>
                    <p className="font-headline text-title-md text-on-surface">{item.title}</p>
                    {item.body && <p className="break-words font-body text-body-sm text-on-surface-variant">{item.body}</p>}
                    {item.link && (
                      <Link
                        to={item.link}
                        onClick={() => openNotification(item)}
                        className="mt-1 font-label text-label-sm text-primary hover:underline"
                      >
                        Lihat Detail
                      </Link>
                    )}
                  </div>
                </div>
                <span className="shrink-0 self-end font-body text-body-sm text-on-surface-variant sm:self-auto">
                  {formatRelative(item.created_at)}
                </span>
              </article>
            );
          })}
          {filtered.length === 0 && (
            <div className="p-10 text-center">
              <p className="font-headline text-title-md">Tidak ada notifikasi</p>
              <p className="mt-1 font-body text-body-sm text-on-surface-variant">Notifikasi pada kategori ini belum tersedia.</p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
