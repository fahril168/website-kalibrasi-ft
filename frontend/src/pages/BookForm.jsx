import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, Save, Search, Upload, X } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, resolveAssetUrl } from "../api";
import { Button, Card, Input, Modal, Select } from "../components/ui";

const emptyForm = {
  title: "",
  isbn: "",
  publisher: "",
  publication_year: "",
  category_id: "",
  study_program_id: "",
  shelf_location: "",
  description: "",
  keywords: "",
  cover_image: "",
  author_ids: [],
};

function errorMessage(error, fallback = "Buku gagal disimpan. Silakan periksa kembali data yang diisi.") {
  const detail = error?.response?.data?.detail;
  if (Array.isArray(detail)) return detail.map((item) => item.msg).join(", ");
  return detail || fallback;
}

export default function BookForm() {
  const { bookId } = useParams();
  const editing = Boolean(bookId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [selectedAuthors, setSelectedAuthors] = useState([]);
  const [authorQuery, setAuthorQuery] = useState("");
  const [authorSearchPage, setAuthorSearchPage] = useState(1);
  const [authorMessage, setAuthorMessage] = useState("");
  const [authorModalOpen, setAuthorModalOpen] = useState(false);
  const [newAuthorName, setNewAuthorName] = useState("");
  const [authorCreateError, setAuthorCreateError] = useState("");
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState("");

  const book = useQuery({
    queryKey: ["book-edit", bookId],
    queryFn: async () => (await api.get(`/books/${bookId}`)).data,
    enabled: editing,
  });
  const categories = useQuery({
    queryKey: ["catalog-categories"],
    queryFn: async () => (await api.get("/categories")).data,
  });
  const programs = useQuery({
    queryKey: ["catalog-study-programs"],
    queryFn: async () => (await api.get("/study-programs")).data,
  });
  const authorSearchTerm = authorQuery.trim();
  const authorSearch = useQuery({
    queryKey: ["catalog-author-search", authorSearchTerm, authorSearchPage],
    queryFn: async () => (await api.get("/authors/search", {
      params: { q: authorSearchTerm, page: authorSearchPage, limit: 10 },
    })).data,
    enabled: authorSearchTerm.length >= 2,
  });

  useEffect(() => {
    if (!book.data) return;
    setForm({
      title: book.data.title || "",
      isbn: book.data.isbn || "",
      publisher: book.data.publisher || "",
      publication_year: book.data.publication_year || "",
      category_id: book.data.category?.id ? String(book.data.category.id) : "",
      study_program_id: book.data.study_program_id ? String(book.data.study_program_id) : "",
      shelf_location: book.data.shelf_location || "",
      description: book.data.description || "",
      keywords: book.data.keywords || "",
      cover_image: book.data.cover_image || "",
      author_ids: book.data.authors?.map((author) => author.id) || [],
    });
    setSelectedAuthors(book.data.authors || []);
  }, [book.data]);

  const saveBook = useMutation({
    mutationFn: async () => {
      const payload = {
        title: form.title.trim(),
        isbn: form.isbn.trim() || null,
        publisher: form.publisher.trim() || null,
        publication_year: form.publication_year ? Number(form.publication_year) : null,
        category_id: form.category_id ? Number(form.category_id) : null,
        study_program_id: form.study_program_id ? Number(form.study_program_id) : null,
        shelf_location: form.shelf_location.trim() || null,
        description: form.description.trim() || null,
        keywords: form.keywords.trim() || null,
        cover_image: form.cover_image.trim() || null,
        author_ids: form.author_ids,
      };
      const response = editing
        ? await api.put(`/books/${bookId}`, payload)
        : await api.post("/books", payload);
      const saved = response.data;

      if (coverFile) {
        const data = new FormData();
        data.append("file", coverFile);
        await api.post(`/books/${saved.id}/cover-upload`, data, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setCoverFile(null);
        setCoverPreview("");
      }
      return saved;
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ["catalog-books"] });
      await queryClient.invalidateQueries({ queryKey: ["manage-books"] });
      await queryClient.invalidateQueries({ queryKey: ["manage-book-options"] });
      await queryClient.invalidateQueries({ queryKey: ["public-latest-books"] });
      await queryClient.invalidateQueries({ queryKey: ["book-detail", String(saved.id)] });
      navigate(`/manajemen-buku/${saved.id}`);
    },
  });

  const createAuthor = useMutation({
    mutationFn: async () => (await api.post("/authors", { name: newAuthorName.trim() })).data,
    onSuccess: async (author) => {
      selectAuthor(author);
      setAuthorModalOpen(false);
      setNewAuthorName("");
      setAuthorCreateError("");
      await queryClient.invalidateQueries({ queryKey: ["catalog-author-search"] });
    },
    onError: (failure) => {
      if (failure.response?.status === 409) {
        setAuthorModalOpen(false);
        setNewAuthorName("");
        setAuthorSearchPage(1);
        setAuthorQuery(newAuthorName.trim());
        setAuthorMessage("Penulis sudah terdaftar. Pilih dari hasil pencarian.");
        return;
      }
      setAuthorCreateError(errorMessage(failure, "Penulis gagal ditambahkan. Periksa nama dan coba lagi."));
    },
  });

  function setValue(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function selectAuthor(author) {
    setSelectedAuthors((current) => (
      current.some((selected) => selected.id === author.id)
        ? current
        : [...current, author]
    ));
    setForm((current) => ({
      ...current,
      author_ids: current.author_ids.includes(author.id)
        ? current.author_ids
        : [...current.author_ids, author.id],
    }));
    setAuthorQuery("");
    setAuthorSearchPage(1);
    setAuthorMessage("");
  }

  function removeAuthor(authorId) {
    setSelectedAuthors((current) => current.filter((author) => author.id !== authorId));
    setForm((current) => ({
      ...current,
      author_ids: current.author_ids.filter((id) => id !== authorId),
    }));
  }

  function submit(event) {
    event.preventDefault();
    saveBook.mutate();
  }

  function handleCoverFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  }

  if (editing && book.isLoading) {
    return <p className="font-body text-body-md text-on-surface-variant">Memuat data buku...</p>;
  }
  if (editing && book.isError) {
    return <p role="alert" className="rounded-card bg-danger-container p-4 font-body text-body-md text-on-danger-container">
      {book.error?.response?.data?.detail || "Data buku tidak dapat dimuat."}
    </p>;
  }

  const metadataError = categories.isError || programs.isError;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link to="/manajemen-buku" className="inline-flex items-center gap-2 font-label text-label-md text-primary hover:text-secondary">
          <ArrowLeft className="h-4 w-4" /> Manajemen Buku
        </Link>
        <h1 className="mt-3 font-headline text-headline-lg text-on-surface">
          {editing ? "Edit Buku" : "Tambah Buku"}
        </h1>
        <p className="mt-1 font-body text-body-md text-on-surface-variant">
          {editing
            ? "Perbarui metadata bibliografi, program studi, dan sampul buku."
            : "Tambahkan judul buku beserta metadata bibliografi dan relevansi koleksi."}
        </p>
      </div>

      {metadataError && (
        <p role="alert" className="rounded-card border border-danger/30 bg-danger-container p-4 font-body text-body-sm text-on-danger-container">
          Data kategori atau program studi gagal dimuat. Muat ulang halaman atau hubungi administrator.
        </p>
      )}
      {saveBook.isError && (
        <p role="alert" className="rounded-card border border-danger/30 bg-danger-container p-4 font-body text-body-sm text-on-danger-container">
          {errorMessage(saveBook.error)}
        </p>
      )}

      <form onSubmit={submit} className="grid items-start gap-5 xl:grid-cols-[1fr_300px]">
        <Card className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Judul Buku *"
            value={form.title}
            onChange={(event) => setValue("title", event.target.value)}
            placeholder="Masukkan judul buku"
            maxLength={255}
            required
            containerClassName="sm:col-span-2"
          />
          <Input
            label="ISBN"
            value={form.isbn}
            onChange={(event) => setValue("isbn", event.target.value)}
            placeholder="ISBN"
            maxLength={20}
          />
          <Input
            label="Penerbit"
            value={form.publisher}
            onChange={(event) => setValue("publisher", event.target.value)}
            placeholder="Nama penerbit"
            maxLength={150}
          />
          <Input
            label="Tahun Terbit"
            type="number"
            min="0"
            max="9999"
            value={form.publication_year}
            onChange={(event) => setValue("publication_year", event.target.value)}
            placeholder="Contoh: 2025"
          />
          <Select
            label="Kategori Koleksi"
            value={form.category_id}
            onChange={(event) => setValue("category_id", event.target.value)}
          >
            <option value="">Pilih kategori</option>
            {categories.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </Select>
          <Select
            label="Program Studi"
            value={form.study_program_id}
            onChange={(event) => setValue("study_program_id", event.target.value)}
          >
            <option value="">Semua program studi</option>
            {programs.data?.map((program) => (
              <option key={program.id} value={program.id}>
                {program.name}{program.degree ? ` (${program.degree})` : ""}
              </option>
            ))}
          </Select>
          <div className="flex flex-col gap-2 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-label-md text-on-surface">Penulis (opsional)</span>
              <Button
                type="button"
                variant="outline"
                className="px-3 py-1.5 text-label-md"
                onClick={() => {
                  setNewAuthorName(authorSearchTerm);
                  setAuthorCreateError("");
                  createAuthor.reset();
                  setAuthorModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Tambah penulis baru
              </Button>
            </div>
            {selectedAuthors.length > 0 ? (
              <div className="flex flex-wrap gap-2" aria-label="Penulis terpilih">
                {selectedAuthors.map((author) => (
                  <span key={author.id} className="inline-flex items-center gap-1 rounded-full bg-primary-container px-3 py-1 font-body text-body-sm text-on-primary-container">
                    {author.name}
                    <button
                      type="button"
                      onClick={() => removeAuthor(author.id)}
                      aria-label={`Hapus ${author.name}`}
                      className="rounded-full p-0.5 hover:bg-primary/10"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="font-body text-body-sm text-on-surface-variant">
                Belum ada penulis dipilih. Kolom ini boleh dikosongkan.
              </p>
            )}
            <label className="relative flex flex-col gap-1.5">
              <span className="sr-only">Cari penulis terdaftar</span>
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-on-surface-variant" />
              <input
                type="search"
                value={authorQuery}
                onChange={(event) => {
                  setAuthorQuery(event.target.value);
                  setAuthorSearchPage(1);
                  setAuthorMessage("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.preventDefault();
                }}
                placeholder="Cari nama penulis..."
                maxLength={150}
                className="field pl-10"
                aria-describedby="authors-help"
              />
            </label>
            <div id="authors-help" className="font-body text-body-sm text-on-surface-variant">
              {authorMessage && <p role="status" className="mb-1">{authorMessage}</p>}
              {authorSearchTerm.length < 2 ? (
                <p>Ketik minimal 2 karakter untuk mencari penulis.</p>
              ) : authorSearch.isLoading ? (
                <p role="status">Mencari penulis...</p>
              ) : authorSearch.isError ? (
                <div role="alert" className="flex flex-wrap items-center gap-2 text-danger">
                  <span>{errorMessage(authorSearch.error, "Pencarian penulis gagal. Coba lagi.")}</span>
                  <button type="button" onClick={() => authorSearch.refetch()} className="font-label underline">
                    Coba lagi
                  </button>
                </div>
              ) : authorSearch.data?.items?.length ? (
                <div className="mt-1 flex flex-col overflow-hidden rounded-input border border-outline bg-surface">
                  {authorSearch.data.items
                    .filter((author) => !form.author_ids.includes(author.id))
                    .map((author) => (
                      <button
                        key={author.id}
                        type="button"
                        onClick={() => selectAuthor(author)}
                        className="px-3 py-2 text-left font-body text-body-sm text-on-surface hover:bg-surface-subtle"
                      >
                        {author.name}
                      </button>
                    ))}
                  {authorSearch.data.items.every((author) => form.author_ids.includes(author.id)) && (
                    <p className="px-3 py-2">Semua hasil sudah dipilih.</p>
                  )}
                  {authorSearch.data.pages > 1 && (
                    <div className="flex items-center justify-between border-t border-outline px-3 py-2">
                      <button
                        type="button"
                        disabled={authorSearchPage <= 1}
                        onClick={() => setAuthorSearchPage((page) => page - 1)}
                        className="font-label text-label-sm text-primary disabled:opacity-40"
                      >
                        Sebelumnya
                      </button>
                      <span>Halaman {authorSearch.data.page} dari {authorSearch.data.pages}</span>
                      <button
                        type="button"
                        disabled={authorSearchPage >= authorSearch.data.pages}
                        onClick={() => setAuthorSearchPage((page) => page + 1)}
                        className="font-label text-label-sm text-primary disabled:opacity-40"
                      >
                        Berikutnya
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p role="status">Penulis tidak ditemukan. Anda dapat menambahkannya.</p>
              )}
            </div>
          </div>
          <Input
            label="Nomor Rak"
            value={form.shelf_location}
            onChange={(event) => setValue("shelf_location", event.target.value)}
            placeholder="Contoh: A-01"
            maxLength={100}
          />
          <Input
            label="Kata Kunci"
            value={form.keywords}
            onChange={(event) => setValue("keywords", event.target.value)}
            placeholder="Pisahkan kata kunci dengan koma"
            maxLength={255}
            containerClassName="sm:col-span-2"
          />
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="font-label text-label-md text-on-surface">Sinopsis / Deskripsi</span>
            <textarea
              value={form.description}
              onChange={(event) => setValue("description", event.target.value)}
              placeholder="Ringkasan materi buku untuk membantu pencarian..."
              rows={5}
              className="field resize-y"
            />
          </label>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <h2 className="font-headline text-title-lg text-on-surface">Sampul Buku</h2>
            <p className="mt-1 font-body text-body-sm text-on-surface-variant">
              Unggah gambar sampul (JPG/PNG/WebP, maks. 2 MB) atau isi URL.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Unggah File Sampul</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleCoverFileChange}
                  className="field"
                />
              </label>
              <Input
                label="URL Sampul (opsional)"
                type="url"
                value={form.cover_image}
                onChange={(event) => setValue("cover_image", event.target.value)}
                placeholder="https://contoh.id/sampul.jpg"
                maxLength={255}
              />
            </div>
            {(coverPreview || form.cover_image) && (
              <img
                src={coverPreview || resolveAssetUrl(form.cover_image)}
                alt="Pratinjau sampul buku"
                className="mt-4 h-48 w-full rounded-card border border-outline object-contain"
              />
            )}
            {coverFile && (
              <p className="mt-2 font-body text-body-xs text-on-surface-variant">File dipilih: {coverFile.name}</p>
            )}
          </Card>
          <Card className="flex flex-col gap-3">
            <Button type="submit" disabled={saveBook.isPending || metadataError}>
              <Save className="h-4 w-4" />
              {saveBook.isPending ? "Menyimpan..." : "Simpan Buku"}
            </Button>
            <Link to="/manajemen-buku" className="rounded-button border border-outline-strong px-4 py-2.5 text-center font-label text-label-lg text-on-surface hover:bg-surface-subtle">
              Batal
            </Link>
          </Card>
        </div>
      </form>
      <Modal
        isOpen={authorModalOpen}
        onClose={() => {
          setAuthorModalOpen(false);
          setAuthorCreateError("");
        }}
        title="Tambah Penulis Baru"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            createAuthor.mutate();
          }}
          className="flex flex-col gap-4"
        >
          <Input
            label="Nama Penulis *"
            value={newAuthorName}
            onChange={(event) => setNewAuthorName(event.target.value)}
            maxLength={150}
            placeholder="Masukkan nama sesuai buku"
            required
            autoFocus
          />
          {authorCreateError && (
            <p role="alert" className="rounded-card bg-danger-container p-3 font-body text-body-sm text-on-danger-container">
              {authorCreateError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAuthorModalOpen(false)}
              disabled={createAuthor.isPending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={createAuthor.isPending || !newAuthorName.trim()}>
              {createAuthor.isPending ? "Menyimpan..." : "Simpan & Pilih"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
