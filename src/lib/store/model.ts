import type {
  Product as PrismaProduct,
  ProductVariant as PrismaVariant,
  Order as PrismaOrder,
} from "@prisma/client";

export type Variant = { label: string; price: number };
export type VariantGroup = { group: string; options: Variant[] };

export type Product = Omit<
  PrismaProduct,
  "description" | "imageUrl" | "priceGrosir" | "grosirMin" | "minimum" | "days"
> & {
  description: string;
  imageUrl: string;
  priceGrosir: number | null;
  grosirMin: number;
  minimum: number;
  days: number;
  variantGroups?: VariantGroup[];
  variants?: PrismaVariant[];
};

export type Order = PrismaOrder;

export type Courier = { value: string; label: string; note: string };

/** Pilihan kurir. Ongkir ditanggung penerima saat barang diserahkan ke ekspedisi (COD / DFOD). */
export const COURIERS: Courier[] = [
  { value: "JNE", label: "JNE", note: "Ongkir dibayar penerima" },
  { value: "J&T (DFOD)", label: "J&T DFOD", note: "Bayar ongkir di tujuan" },
  { value: "SiCepat", label: "SiCepat", note: "Ongkir dibayar penerima" },
  {
    value: "Kurir Instan (Grab/Gojek)",
    label: "Kurir Instan (Grab/Gojek)",
    note: "Ongkir dibayar penerima",
  },
  { value: "Kargo", label: "Kargo", note: "Untuk paket berat / grosir, ongkir dibayar penerima" },
];

export const courierLabel = (value: string) =>
  COURIERS.find((c) => c.value === value)?.label ?? value;

export type Settings = {
  id: number;
  name: string;
  whatsapp: string;
  address: string;
  hours: string;
  bank: string;
  bankAccount: string;
  bankOwner: string;
  shippingFee: number | null;
};

export type OrderItem = {
  name: string;
  quantity: number;
  price: number;
  extra: number;
  variant: string;
  specs: Record<string, string>;
  design_path: string | null;
};

export const rupiah = (value: number) => "Rp" + new Intl.NumberFormat("id-ID").format(value);
export const dateLabel = (value: string | Date) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));

export function variantsOf(value: unknown): Variant[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) =>
    typeof v === "object" &&
    v !== null &&
    !Array.isArray(v) &&
    typeof (v as Record<string, unknown>)["label"] === "string" &&
    typeof (v as Record<string, unknown>)["price"] === "number"
      ? [{ label: (v as { label: string }).label, price: (v as { price: number }).price }]
      : [],
  );
}

export function itemsOf(value: unknown): OrderItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => {
    if (
      typeof v !== "object" ||
      v === null ||
      Array.isArray(v) ||
      typeof (v as Record<string, unknown>)["name"] !== "string" ||
      typeof (v as Record<string, unknown>)["quantity"] !== "number" ||
      typeof (v as Record<string, unknown>)["price"] !== "number" ||
      typeof (v as Record<string, unknown>)["extra"] !== "number"
    )
      return [];
    const rec = v as Record<string, unknown>;
    const specs: Record<string, string> = {};
    const raw = rec["specs"];
    if (raw && typeof raw === "object" && !Array.isArray(raw))
      for (const [k, val] of Object.entries(raw)) if (typeof val === "string") specs[k] = val;
    return [
      {
        name: rec["name"] as string,
        quantity: rec["quantity"] as number,
        price: rec["price"] as number,
        extra: rec["extra"] as number,
        variant: typeof rec["variant"] === "string" ? (rec["variant"] as string) : "Standar",
        specs,
        design_path: typeof rec["design_path"] === "string" ? (rec["design_path"] as string) : null,
      },
    ];
  });
}

/** Pilih harga satuan atau grosir berdasarkan quantity. */
export function unitPriceOf(
  product: Pick<Product, "price" | "priceGrosir" | "grosirMin">,
  quantity: number,
): number {
  if (product.price === null) throw new Error("Harga perlu dikonfirmasi admin");
  if (
    product.priceGrosir !== null &&
    product.priceGrosir !== undefined &&
    quantity >= product.grosirMin
  )
    return product.priceGrosir;
  return product.price;
}

/** Estimasi pengerjaan (hari) berdasarkan jumlah pesanan. */
export function estimateOf(quantity: number): string {
  if (quantity >= 12) return "7 hari";
  if (quantity >= 6) return "5–6 hari";
  if (quantity >= 2) return "4–5 hari";
  return "2–3 hari";
}

/**
 * Hitung total satu baris.
 * `extraPerUnit` = total tambahan harga varian per pcs (dari semua grup terpilih).
 */
export function calculate(
  product: Pick<Product, "price" | "priceGrosir" | "grosirMin" | "minimum">,
  quantity: number,
  extraPerUnit: number,
) {
  if (product.price === null) throw new Error("Harga perlu dikonfirmasi admin");
  if (!Number.isInteger(quantity) || quantity < product.minimum || quantity > 10000)
    throw new Error(`Minimum order ${product.minimum} pcs`);
  const unit = unitPriceOf(product, quantity);
  const subtotal = unit * quantity;
  const extras = extraPerUnit * quantity;
  return { unit, subtotal, extras, total: subtotal + extras };
}

export const MAX_FILE_SIZE = 50 * 1024 * 1024;
export function validateFile(file: Pick<File, "size" | "type">) {
  if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type))
    throw new Error("Gunakan file JPG, PNG, atau PDF");
  if (file.size > MAX_FILE_SIZE) throw new Error("Ukuran file maksimal 50 MB");
}

export function canCollect(
  order: Pick<Order, "paymentStatus" | "delivery" | "pickupReady" | "pickedUpAt" | "pickupToken">,
  token: string,
) {
  return (
    order.paymentStatus === "LUNAS" &&
    order.delivery === "pickup" &&
    order.pickupReady &&
    !order.pickedUpAt &&
    !!order.pickupToken &&
    order.pickupToken === token
  );
}

export const metadata = (title: string, description: string) => ({
  meta: [
    { title: `${title} — Schizo ScreenPrinting` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — Schizo ScreenPrinting` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});

export const whatsappUrl = (
  number: string,
  message = "Halo Schizo ScreenPrinting, saya ingin konsultasi custom printing.",
) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
