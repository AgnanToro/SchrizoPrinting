import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useRef, type FormEvent, type ChangeEvent } from "react";
import { Plus, Pencil, Trash2, Save, X, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminNav } from "@/components/store/dashboard-nav";
import { metadata, rupiah } from "@/lib/store/model";
import {
  adminListProducts,
  adminSaveProduct,
  adminDeleteProduct,
  adminUploadProductImage,
} from "@/lib/fns/admin";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB

const productsQuery = queryOptions({
  queryKey: ["admin-products"],
  queryFn: () => adminListProducts(),
});

export const Route = createFileRoute("/_authenticated/admin/products")({
  head: () =>
    metadata(
      "Manajemen Produk",
      "Tambah dan edit katalog, harga, varian dan minimum order Schizo.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  component: Products,
});

type VariantRow = { group: string; label: string; price: number };
type Form = {
  id: string | null;
  name: string;
  slug: string;
  category: string;
  kind: string;
  description: string;
  price: string;
  priceGrosir: string;
  grosirMin: number;
  minimum: number;
  days: number;
  imageUrl: string;
  active: boolean;
  variants: VariantRow[];
};

const empty: Form = {
  id: null,
  name: "",
  slug: "",
  category: "Kaos & Atasan",
  kind: "shirt",
  description: "",
  price: "",
  priceGrosir: "",
  grosirMin: 12,
  minimum: 1,
  days: 3,
  imageUrl: "",
  active: true,
  variants: [],
};

function Products() {
  const { data: products } = useSuspenseQuery(productsQuery);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const saveFn = useServerFn(adminSaveProduct);
  const deleteFn = useServerFn(adminDeleteProduct);
  const uploadFn = useServerFn(adminUploadProductImage);

  function edit(p: (typeof products)[number]) {
    setForm({
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: p.category,
      kind: p.kind,
      description: p.description,
      price: p.price === null ? "" : String(p.price),
      priceGrosir: p.priceGrosir === null ? "" : String(p.priceGrosir),
      grosirMin: p.grosirMin,
      minimum: p.minimum,
      days: p.days,
      imageUrl: p.imageUrl,
      active: p.active,
      variants: p.variants.map((v) => ({ group: v.groupName, label: v.label, price: v.price })),
    });
    setPreview(p.imageUrl ? p.imageUrl : null);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      await saveFn({
        data: {
          id: form.id,
          name: form.name,
          slug: form.slug,
          category: form.category,
          kind: form.kind,
          description: form.description,
          price: form.price === "" ? null : Number(form.price),
          priceGrosir: form.priceGrosir === "" ? null : Number(form.priceGrosir),
          grosirMin: form.grosirMin,
          minimum: form.minimum,
          days: form.days,
          imageUrl: form.imageUrl,
          active: form.active,
          variants: form.variants.filter((v) => v.group && v.label),
        },
      });
      toast.success("Produk disimpan");
      setForm(null);
      setPreview(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin-products"] }),
        qc.invalidateQueries({ queryKey: ["catalog"] }),
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setBusy(false);
    }
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !form) return;

    // Client-side validation
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error("Ukuran foto melebihi 10 MB");
      return;
    }
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      toast.error("Hanya JPG dan PNG yang diizinkan");
      return;
    }

    setUploading(true);
    try {
      // Show preview
      const reader = new FileReader();
      reader.onload = (evt) => setPreview(evt.target?.result as string);
      reader.readAsDataURL(file);

      // Upload to server
      const base64 = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => {
          const result = r.result as string;
          const b64 = result.split(",")[1];
          if (b64 === undefined) {
            reject(new Error("Gagal membaca file"));
            return;
          }
          resolve(b64);
        };
        r.onerror = () => reject(new Error("Gagal membaca file"));
        r.readAsDataURL(file);
      });

      const result = await uploadFn({
        data: { base64, mimeType: file.type, fileName: file.name },
      });

      setForm({ ...form, imageUrl: result.path });
      toast.success("Foto berhasil diunggah");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunggah foto");
      setPreview(form.imageUrl ? form.imageUrl : null);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function remove(p: (typeof products)[number]) {
    if (!window.confirm(`Hapus ${p.name}? Produk yang dipakai di keranjang tidak dapat dihapus.`))
      return;
    try {
      await deleteFn({ data: { id: p.id } });
      toast.success("Produk dihapus");
      await qc.invalidateQueries({ queryKey: ["admin-products"] });
      await qc.invalidateQueries({ queryKey: ["catalog"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Produk belum dapat dihapus");
    }
  }

  return (
    <section className="section">
      <div className="wrap">
        <div className="section-header">
          <h1 className="display text-5xl">KELOLA PRODUK.</h1>
          <Button
            onClick={() => {
              setForm({ ...empty });
              setPreview(null);
            }}
          >
            <Plus />
            Tambah Produk
          </Button>
        </div>
        <AdminNav />
        {form && (
          <form
            className="max-w-3xl border-t border-b border-border py-7 mb-8"
            onSubmit={(e) => void save(e)}
          >
            <div className="section-header">
              <h2 className="display text-3xl">{form.id ? "EDIT PRODUK" : "PRODUK BARU"}</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Tutup editor"
                onClick={() => {
                  setForm(null);
                  setPreview(null);
                }}
              >
                <X />
              </Button>
            </div>
            <div className="field-grid">
              <div className="field-group">
                <label className="form-label" htmlFor="product-name">
                  Nama produk
                </label>
                <input
                  id="product-name"
                  className="field"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="slug">
                  Alamat singkat produk
                </label>
                <input
                  id="slug"
                  className="field"
                  required
                  pattern="[a-z0-9-]+"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="category">
                  Kategori
                </label>
                <select
                  id="category"
                  className="field"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {["Kaos & Atasan", "Merchandise", "Outerwear & Tas", "Layanan"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="kind">
                  Jenis produk
                </label>
                <select
                  id="kind"
                  className="field"
                  value={form.kind}
                  onChange={(e) => setForm({ ...form, kind: e.target.value })}
                >
                  <option value="shirt">Kaos</option>
                  <option value="cap">Topi</option>
                  <option value="mug">Mug</option>
                  <option value="other">Lainnya</option>
                </select>
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="price">
                  Harga satuan / pcs (Rp)
                </label>
                <input
                  id="price"
                  type="number"
                  min={0}
                  className="field"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
                <p className="helper">Kosongkan untuk produk penawaran.</p>
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="priceGrosir">
                  Harga grosir / pcs (Rp)
                </label>
                <input
                  id="priceGrosir"
                  type="number"
                  min={0}
                  className="field"
                  value={form.priceGrosir}
                  onChange={(e) => setForm({ ...form, priceGrosir: e.target.value })}
                />
                <p className="helper">Kosongkan bila tidak ada harga grosir.</p>
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="grosirMin">
                  Minimum grosir (pcs)
                </label>
                <input
                  id="grosirMin"
                  type="number"
                  min={1}
                  required
                  className="field"
                  value={form.grosirMin}
                  onChange={(e) => setForm({ ...form, grosirMin: Number(e.target.value) })}
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="minimum">
                  Minimum order (pcs)
                </label>
                <input
                  id="minimum"
                  type="number"
                  min={1}
                  required
                  className="field"
                  value={form.minimum}
                  onChange={(e) => setForm({ ...form, minimum: Number(e.target.value) })}
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="days">
                  Estimasi dasar (hari)
                </label>
                <input
                  id="days"
                  type="number"
                  min={1}
                  required
                  className="field"
                  value={form.days}
                  onChange={(e) => setForm({ ...form, days: Number(e.target.value) })}
                />
              </div>
              <label className="flex gap-3 items-center">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                Tampilkan di katalog
              </label>
            </div>
            <div className="field-group">
              <label className="form-label" htmlFor="description">
                Deskripsi
              </label>
              <textarea
                id="description"
                className="field"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="form-label" htmlFor="image-url">
                Alamat foto produk
              </label>
              {/* Upload Zone */}
              <div className="flex flex-col gap-2 mb-2">
                <div className="flex gap-2 items-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="image-file"
                    accept="image/jpeg,image/png"
                    className="hidden"
                    onChange={(e) => void handleFileSelect(e)}
                    disabled={uploading}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="mr-1 h-4 w-4" />
                    {uploading ? "Mengunggah..." : "Pilih Foto"}
                  </Button>
                  <span className="text-xs text-muted-foreground">JPG / PNG, maks. 10 MB</span>
                </div>
                {preview && (
                  <div className="relative w-24 h-24 rounded border border-border overflow-hidden bg-muted">
                    <img
                      src={preview}
                      alt="Pratinjau foto produk"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Hapus foto"
                      className="absolute top-0.5 right-0.5 bg-background/80 rounded-full p-0.5 hover:bg-background"
                      onClick={() => {
                        setPreview(null);
                        setForm({ ...form, imageUrl: "" });
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
              <input
                id="image-url"
                className="field"
                placeholder="Atau ketik URL foto secara manual"
                value={form.imageUrl}
                onChange={(e) => {
                  setForm({ ...form, imageUrl: e.target.value });
                  if (!e.target.value) setPreview(null);
                }}
              />
            </div>
            <h3 className="font-semibold mt-7 mb-1">Varian & tambahan per pcs</h3>
            <p className="helper mb-4">
              Kelompokkan opsi dengan nama grup yang sama (contoh: Ukuran Kaos, Sisi & Ukuran
              Sablon).
            </p>
            {form.variants.map((v, i) => (
              <div className="flex flex-wrap items-center gap-3 mb-3" key={i}>
                <input
                  className="field max-w-48"
                  aria-label={`Grup varian ${i + 1}`}
                  placeholder="Grup"
                  required
                  value={v.group}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      variants: form.variants.map((x, n) =>
                        n === i ? { ...x, group: e.target.value } : x,
                      ),
                    })
                  }
                />
                <input
                  className="field flex-1"
                  aria-label={`Nama varian ${i + 1}`}
                  placeholder="Label opsi"
                  required
                  value={v.label}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      variants: form.variants.map((x, n) =>
                        n === i ? { ...x, label: e.target.value } : x,
                      ),
                    })
                  }
                />
                <input
                  className="field max-w-36"
                  type="number"
                  min={0}
                  aria-label={`Harga varian ${i + 1}`}
                  required
                  value={v.price}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      variants: form.variants.map((x, n) =>
                        n === i ? { ...x, price: Number(e.target.value) } : x,
                      ),
                    })
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Hapus varian ${i + 1}`}
                  onClick={() =>
                    setForm({ ...form, variants: form.variants.filter((_, n) => n !== i) })
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setForm({
                  ...form,
                  variants: [...form.variants, { group: "", label: "", price: 0 }],
                })
              }
            >
              <Plus />
              Tambah Varian
            </Button>
            <div className="mt-7">
              <Button disabled={busy || uploading}>
                <Save />
                {busy ? "Menyimpan..." : uploading ? "Mengunggah foto..." : "Simpan Produk"}
              </Button>
            </div>
          </form>
        )}
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Produk</th>
                <th>Kategori</th>
                <th>Satuan</th>
                <th>Grosir</th>
                <th>Min.</th>
                <th>Aktif</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex gap-3 items-center">
                      {p.imageUrl && <img src={p.imageUrl} alt="" />}
                      <strong>{p.name}</strong>
                    </div>
                  </td>
                  <td>{p.category}</td>
                  <td>{p.price === null ? "Penawaran" : rupiah(p.price)}</td>
                  <td>
                    {p.priceGrosir === null ? "—" : `${rupiah(p.priceGrosir)} (≥${p.grosirMin})`}
                  </td>
                  <td>{p.minimum}</td>
                  <td>{p.active ? "Ya" : "Tidak"}</td>
                  <td>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title={`Edit ${p.name}`}
                        aria-label={`Edit ${p.name}`}
                        onClick={() => edit(p)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title={`Hapus ${p.name}`}
                        aria-label={`Hapus ${p.name}`}
                        onClick={() => void remove(p)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
