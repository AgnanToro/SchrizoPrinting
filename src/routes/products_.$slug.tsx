import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useMemo } from "react";
import {
  ArrowRight,
  ChevronRight,
  MessageCircle,
  ShoppingBag,
  Minus,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FilePicker } from "@/components/store/file-picker";
import { useStoreAuth } from "@/components/store/auth-context";
import { catalogQuery } from "@/lib/store/queries";
import {
  metadata,
  rupiah,
  calculate,
  estimateOf,
  whatsappUrl,
  type VariantGroup,
} from "@/lib/store/model";
import { uploadOrderFile } from "@/lib/store/upload.functions";
import { addToCart } from "@/lib/fns/store";

export const Route = createFileRoute("/products_/$slug")({
  loader: async ({ context }) => {
    return await context.queryClient.ensureQueryData(catalogQuery);
  },
  head: ({ loaderData, params }) => {
    const p = loaderData?.products.find((p) => p.slug === params.slug);
    return metadata(p?.name ?? "Produk", p?.description ?? "Produk custom Schizo ScreenPrinting.");
  },
  component: ProductDetail,
});

function defaultSelection(groups: VariantGroup[]): Record<string, number> {
  const sel: Record<string, number> = {};
  for (const g of groups) sel[g.group] = 0;
  return sel;
}

function ProductDetail() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(catalogQuery);
  const product = data.products.find((p) => p.slug === slug);
  const groups = product?.variantGroups ?? [];
  const [selection, setSelection] = useState<Record<string, number>>(() =>
    defaultSelection(groups),
  );
  const [color, setColor] = useState("Hitam");
  const [notes, setNotes] = useState("");
  const [qty, setQty] = useState(product?.minimum ?? 1);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const { user } = useStoreAuth();
  const qc = useQueryClient();
  const upload = useServerFn(uploadOrderFile);
  const addFn = useServerFn(addToCart);

  const extraPerUnit = useMemo(() => {
    let sum = 0;
    for (const g of groups) {
      const idx = selection[g.group] ?? 0;
      sum += g.options[idx]?.price ?? 0;
    }
    return sum;
  }, [groups, selection]);

  if (!product)
    return (
      <div className="wrap empty-state">
        <h1 className="display">Produk tidak ditemukan</h1>
        <Button asChild>
          <Link to="/products">Kembali ke katalog</Link>
        </Button>
      </div>
    );

  const quote = product.price === null;
  let total = { unit: 0, subtotal: 0, extras: 0, total: 0 };
  try {
    total = calculate(product, qty, extraPerUnit);
  } catch {
    /* invalid quantities handled on submit */
  }
  const selectedLabels = groups
    .map((g) => g.options[selection[g.group] ?? 0]?.label)
    .filter(Boolean);

  async function add() {
    if (!product || !user) return;
    setBusy(true);
    try {
      calculate(product, qty, extraPerUnit);
      let path: string | null = null;
      if (file) {
        const form = new FormData();
        form.set("file", file);
        path = await upload({ data: form });
      }
      const specs: Record<string, string> = {
        ...(product.kind === "shirt" ? { color } : {}),
        notes,
      };
      for (const g of groups) specs[g.group] = g.options[selection[g.group] ?? 0]?.label ?? "";
      await addFn({
        data: {
          productId: product.id,
          quantity: qty,
          variantLabel: selectedLabels.join(" · ") || "Standar",
          variantPrice: extraPerUnit,
          specs,
          designPath: path,
        },
      });
      await qc.invalidateQueries({ queryKey: ["cart"] });
      setAdded(true);
      toast.success("Produk ditambahkan ke keranjang");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menambahkan produk");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section">
      <div className="wrap">
        <div className="breadcrumb">
          <Link to="/">Beranda</Link>
          <ChevronRight />
          <Link to="/products">Produk</Link>
          <ChevronRight />
          <span>{product.name}</span>
        </div>
        <div className="detail-grid">
          <div>
            {product.imageUrl ? (
              <img className="detail-photo" src={product.imageUrl} alt={product.name} />
            ) : (
              <div className="detail-photo grid place-items-center">
                <ShoppingBag className="size-20 text-muted-foreground" />
              </div>
            )}
            <div className="flex gap-5 mt-5 text-xs text-muted-foreground">
              <span className="flex gap-2 items-center">
                <ShieldCheck className="size-4" />
                Custom sesuai desainmu
              </span>
              <span>Estimasi {estimateOf(qty)}</span>
            </div>
            <p className="helper">Foto merupakan ilustrasi desain custom.</p>
          </div>
          <div>
            <span className="eyebrow text-muted-foreground">{product.category}</span>
            <h1 className="detail-title display">{product.name.toUpperCase()}</h1>
            <p className="detail-description">{product.description}</p>
            <div className="detail-price">
              {product.price === null ? "Minta penawaran" : rupiah(product.price)}
              {product.price !== null && <small> / pcs · Min. {product.minimum} pcs</small>}
            </div>
            {product.price !== null && product.priceGrosir !== null && (
              <p className="helper mb-2">
                Harga grosir {rupiah(product.priceGrosir)}/pcs untuk pembelian ≥ {product.grosirMin}{" "}
                pcs.
              </p>
            )}
            {quote ? (
              <div className="alert-box">
                Harga produk ini disesuaikan dengan kebutuhan kamu.
                <Button asChild className="mt-3 w-full">
                  <a
                    href={whatsappUrl(
                      data.settings.whatsapp,
                      `Halo Schizo, saya ingin penawaran ${product.name}, ${qty} pcs.`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle />
                    Konsultasi Harga
                  </a>
                </Button>
              </div>
            ) : (
              <>
                {product.kind === "shirt" && (
                  <div className="field-group">
                    <label className="form-label" htmlFor="color">
                      Warna kaos
                    </label>
                    <select
                      id="color"
                      className="field"
                      value={color}
                      onChange={(e) => {
                        setColor(e.target.value);
                        setAdded(false);
                      }}
                    >
                      <option>Hitam</option>
                      <option>Putih</option>
                    </select>
                  </div>
                )}
                {groups.map((g) => (
                  <div className="field-group" key={g.group}>
                    <label className="form-label">{g.group}</label>
                    <div className="choice-row">
                      {g.options.map((opt, i) => (
                        <Button
                          key={opt.label}
                          variant="outline"
                          data-active={(selection[g.group] ?? 0) === i}
                          onClick={() => {
                            setSelection({ ...selection, [g.group]: i });
                            setAdded(false);
                          }}
                        >
                          {opt.label}
                          {opt.price ? ` (+${rupiah(opt.price)})` : ""}
                        </Button>
                      ))}
                    </div>
                  </div>
                ))}
                <div className="field-group">
                  <label className="form-label" htmlFor="quantity">
                    Jumlah pesanan
                  </label>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Kurangi jumlah"
                      disabled={qty <= product.minimum}
                      onClick={() => {
                        setQty((q) => q - 1);
                        setAdded(false);
                      }}
                    >
                      <Minus />
                    </Button>
                    <input
                      id="quantity"
                      type="number"
                      min={product.minimum}
                      max={10000}
                      className="field w-24 text-center"
                      value={qty}
                      onChange={(e) => {
                        setQty(Number(e.target.value));
                        setAdded(false);
                      }}
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Tambah jumlah"
                      onClick={() => {
                        setQty((q) => q + 1);
                        setAdded(false);
                      }}
                    >
                      <Plus />
                    </Button>
                    <span className="helper ml-2">Min. {product.minimum} pcs</span>
                  </div>
                </div>
                <div className="field-group">
                  <label className="form-label">
                    File desain{" "}
                    <span className="text-muted-foreground font-normal">(opsional)</span>
                  </label>
                  <FilePicker
                    file={file}
                    onChange={(f) => {
                      setFile(f);
                      setAdded(false);
                    }}
                  />
                  <p className="helper">
                    File JPG dan PNG sebaiknya menggunakan background transparan dan resolusi jernih
                    agar hasil sablon tidak pecah.
                  </p>
                </div>
                <div className="field-group">
                  <label className="form-label" htmlFor="notes">
                    Catatan <span className="text-muted-foreground font-normal">(opsional)</span>
                  </label>
                  <textarea
                    id="notes"
                    className="field"
                    placeholder="Detail tambahan untuk pesanan kamu..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <div className="summary">
                  <div className="summary-row">
                    <span>
                      {rupiah(total.unit)} × {qty} pcs
                    </span>
                    <span>{rupiah(total.subtotal)}</span>
                  </div>
                  <div className="summary-row">
                    <span>Tambahan varian</span>
                    <span>{rupiah(total.extras)}</span>
                  </div>
                  <div className="summary-total">
                    <span>Total produk</span>
                    <span>{rupiah(total.total)}</span>
                  </div>
                  <p className="helper mb-5">
                    Estimasi pengerjaan {estimateOf(qty)}. Belum termasuk ongkir.
                  </p>
                </div>
                {!user ? (
                  <Button asChild size="lg" className="w-full">
                    <Link to="/auth">
                      Masuk untuk Memesan <ArrowRight />
                    </Link>
                  </Button>
                ) : added ? (
                  <Button asChild size="lg" className="w-full">
                    <Link to="/checkout">
                      Lanjut ke Checkout <ArrowRight />
                    </Link>
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    className="w-full"
                    disabled={busy || qty < product.minimum}
                    onClick={() => void add()}
                  >
                    <ShoppingBag />
                    {busy ? "Menyimpan..." : "Tambah ke Keranjang"}
                  </Button>
                )}
                <a
                  className="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground"
                  href={whatsappUrl(data.settings.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle className="size-4" />
                  Ada pertanyaan? Konsultasi dulu
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
