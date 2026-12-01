import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Shirt, ShoppingBag, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { rupiah, type Product } from "@/lib/store/model";
export const categories = [
  "Semua Produk",
  "Kaos & Atasan",
  "Merchandise",
  "Outerwear & Tas",
  "Layanan",
  "Produk Lainnya",
];
export function ProductCard({ product, index = 1 }: { product: Product; index?: number }) {
  return (
    <article className="product-card">
      <Link to="/products/$slug" params={{ slug: product.slug }}>
        <div className="product-image">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} loading="lazy" />
          ) : (
            <div className="product-fallback">
              {product.kind === "shirt" ? <Shirt /> : <ShoppingBag />}
              <span className="eyebrow">CUSTOM MADE</span>
            </div>
          )}
          {product.price !== null && (
            <span className={`product-badge ${index === 0 ? "hot" : ""}`}>
              {index === 0 ? "Paling Diminati" : "Bisa Custom"}
            </span>
          )}
        </div>
        <div className="product-info">
          <span className="eyebrow">{product.category}</span>
          <h3>{product.name}</h3>
          <div className="product-price-row">
            <strong>
              {product.price === null ? "Minta penawaran" : rupiah(product.price)}
              {product.price !== null && <small> / pcs</small>}
            </strong>
            <span className="product-arrow">
              <ArrowUpRight />
            </span>
          </div>
          <div className="product-meta">
            <span>
              {product.price === null
                ? "Harga sesuai spesifikasi"
                : product.priceGrosir !== null && product.priceGrosir !== undefined
                  ? `Grosir ${rupiah(product.priceGrosir)} (≥${product.grosirMin})`
                  : `Min. ${product.minimum} pcs`}
            </span>
            {product.price !== null && <span>Estimasi {product.days} hari</span>}
          </div>
        </div>
      </Link>
    </article>
  );
}
export function Catalog({ products, compact = false }: { products: Product[]; compact?: boolean }) {
  const [category, setCategory] = useState("Semua Produk");
  const [search, setSearch] = useState("");
  const filtered = products.filter(
    (p) =>
      (category === "Semua Produk" || p.category === category) &&
      p.name.toLowerCase().includes(search.toLowerCase()),
  );
  const shown = compact ? filtered.slice(0, 3) : filtered;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="category-tabs">
          {categories.map((c) => (
            <Button
              key={c}
              variant="outline"
              data-active={category === c}
              onClick={() => setCategory(c)}
            >
              {c}
            </Button>
          ))}
        </div>
        {!compact && (
          <label className="relative mb-6 max-w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              className="field !pl-12"
              aria-label="Cari produk"
              placeholder="Cari produk"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        )}
      </div>
      {shown.length ? (
        <div className="product-grid">
          {shown.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <ShoppingBag />
          <h2 className="display">Belum ada produk</h2>
          <p>Coba kategori lain atau konsultasikan kebutuhan kamu.</p>
        </div>
      )}
    </>
  );
}
