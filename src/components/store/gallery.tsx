import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export type GalleryCategory = "Semua" | "Sablon Manual" | "Sablon DTF" | "Topi & Polo" | "Packing";

export interface GalleryItem {
  src: string;
  title: string;
  category: Exclude<GalleryCategory, "Semua">;
}

export const galleryCategories: GalleryCategory[] = [
  "Semua",
  "Sablon Manual",
  "Sablon DTF",
  "Topi & Polo",
  "Packing",
];

export const galleryItems: GalleryItem[] = [
  {
    src: "/images/gallery/sablon-manual-proses.jpg",
    title: "Proses Sablon Manual — Meja Screen Printing",
    category: "Sablon Manual",
  },
  {
    src: "/images/gallery/dtf-teater-lima.jpg",
    title: "Kaos Teater Lima SMAN 5 Semarang",
    category: "Sablon DTF",
  },
  {
    src: "/images/gallery/topi-trucker-schizo.jpg",
    title: "Topi Trucker Custom — Schizo Project",
    category: "Topi & Polo",
  },
  {
    src: "/images/gallery/sablon-meja-young-dumb.jpg",
    title: "Produksi Kaos Komunitas di Meja Sablon",
    category: "Sablon Manual",
  },
  {
    src: "/images/gallery/polo-ptsl.jpg",
    title: "Polo Shirt Panitia PTSL Desa Karangrejo",
    category: "Topi & Polo",
  },
  {
    src: "/images/gallery/packing-siap-kirim.jpg",
    title: "Hasil Produksi Terpacking Rapi Siap Kirim",
    category: "Packing",
  },
  {
    src: "/images/gallery/dtf-onibaku.jpg",
    title: "Hasil Press DTF — Kaos Onibaku",
    category: "Sablon DTF",
  },
  {
    src: "/images/gallery/topi-rimba-ptsl.jpg",
    title: "Topi Rimba Custom Panitia PTSL",
    category: "Topi & Polo",
  },
  {
    src: "/images/gallery/sablon-meja-modric.jpg",
    title: "Sablon Kaos Navy — Modric Cell",
    category: "Sablon Manual",
  },
  {
    src: "/images/gallery/sablon-meja-esensaga.jpg",
    title: "Kaos Kelas 8H Esensaga (Maroon)",
    category: "Sablon Manual",
  },
  {
    src: "/images/gallery/dtf-2stroke-gank.jpg",
    title: "Kaos Komunitas 2 Stroke Gank Indonesia",
    category: "Sablon DTF",
  },
  {
    src: "/images/gallery/dtf-2stroke-poke.jpg",
    title: "Sablon Kaos No Smoke, No Poke",
    category: "Sablon DTF",
  },
  {
    src: "/images/gallery/dtf-kebo-landoh.jpg",
    title: "Kaos Kebo Landoh MC Purwodadi",
    category: "Sablon DTF",
  },
  {
    src: "/images/gallery/dtf-indihome.jpg",
    title: "Hasil Press Kaos Seragam IndiHome",
    category: "Sablon DTF",
  },
  {
    src: "/images/gallery/polo-satgas-ppkm.jpg",
    title: "Polo Shirt Satgas PPKM Desa Karangrejo",
    category: "Topi & Polo",
  },
];

export function ProductionGallery({ compact = false }: { compact?: boolean }) {
  const [category, setCategory] = useState<GalleryCategory>("Semua");
  const [activeItem, setActiveItem] = useState<GalleryItem | null>(null);

  const filtered =
    category === "Semua" ? galleryItems : galleryItems.filter((g) => g.category === category);
  const shown = compact ? filtered.slice(0, 6) : filtered;

  return (
    <>
      {!compact && (
        <div className="category-tabs">
          {galleryCategories.map((c) => (
            <Button
              key={c}
              type="button"
              variant="outline"
              data-active={category === c}
              onClick={() => setCategory(c)}
            >
              {c}
            </Button>
          ))}
        </div>
      )}

      <div className="product-grid">
        {shown.map((item) => (
          <button
            key={item.src}
            type="button"
            className="product-card text-left cursor-pointer"
            onClick={() => setActiveItem(item)}
          >
            <div className="product-image">
              <img src={item.src} alt={item.title} loading="lazy" />
              <span className="product-badge">{item.category}</span>
            </div>
            <div className="product-info">
              <h3>{item.title}</h3>
            </div>
          </button>
        ))}
      </div>

      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setActiveItem(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-card rounded-md overflow-hidden border border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Tutup pratinjau"
              onClick={() => setActiveItem(null)}
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
            >
              <X className="size-4" />
            </button>
            <img
              src={activeItem.src}
              alt={activeItem.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <span className="eyebrow text-muted-foreground">{activeItem.category}</span>
                <p className="font-semibold text-sm mt-1">{activeItem.title}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
