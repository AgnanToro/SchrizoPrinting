import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

type VariantSeed = { group: string; label: string; price: number };

const products: Array<{
  slug: string;
  name: string;
  category: string;
  kind: string;
  description: string;
  price: number;
  priceGrosir: number;
  grosirMin: number;
  minimum: number;
  days: number;
  imageUrl: string;
  variants: VariantSeed[];
}> = [
  {
    slug: "kaos-sablon-dtf",
    name: "Kaos Sablon DTF",
    category: "Kaos & Atasan",
    kind: "shirt",
    description:
      "Kaos custom dengan detail sablon DTF yang tajam. Untuk komunitas, brand, dan ide yang ingin kamu wujudkan.",
    price: 85000,
    priceGrosir: 65000,
    grosirMin: 12,
    minimum: 1,
    days: 3,
    imageUrl: "/__l5e/assets-v1/609c933b-8dfb-493d-b5b3-60d6a3bcc077/schizo-shirt.png",
    variants: [
      { group: "Ukuran Kaos", label: "S", price: 0 },
      { group: "Ukuran Kaos", label: "M", price: 0 },
      { group: "Ukuran Kaos", label: "L", price: 0 },
      { group: "Ukuran Kaos", label: "XL", price: 0 },
      { group: "Ukuran Kaos", label: "XXL", price: 10000 },
      { group: "Ukuran Kaos", label: "XXXL", price: 10000 },
      { group: "Bahan Kaos", label: "Cotton Combed 30s", price: 0 },
      { group: "Bahan Kaos", label: "Cotton Combed 24s", price: 5000 },
      { group: "Teknik Sablon", label: "Sablon DTF", price: 0 },
      { group: "Teknik Sablon", label: "Plastisol / Rubber", price: 10000 },
      { group: "Sisi & Ukuran Sablon", label: "Depan A4 (1 Sisi)", price: 0 },
      { group: "Sisi & Ukuran Sablon", label: "Depan A3 + Belakang Logo", price: 20000 },
    ],
  },
  {
    slug: "kaos-oversize",
    name: "Kaos Oversize",
    category: "Kaos & Atasan",
    kind: "shirt",
    description:
      "Kaos potongan oversize bahan Cotton Combed 24s/30s dengan sablon DTF atau Plastisol/Rubber. Cocok untuk brand streetwear & komunitas.",
    price: 95000,
    priceGrosir: 75000,
    grosirMin: 12,
    minimum: 1,
    days: 3,
    imageUrl: "",
    variants: [
      { group: "Ukuran Kaos", label: "S", price: 0 },
      { group: "Ukuran Kaos", label: "M", price: 0 },
      { group: "Ukuran Kaos", label: "L", price: 0 },
      { group: "Ukuran Kaos", label: "XL", price: 0 },
      { group: "Ukuran Kaos", label: "XXL", price: 10000 },
      { group: "Teknik Sablon", label: "Sablon DTF", price: 0 },
      { group: "Teknik Sablon", label: "Plastisol / Rubber", price: 10000 },
    ],
  },
  {
    slug: "kaos-polo",
    name: "Kaos Polo",
    category: "Kaos & Atasan",
    kind: "shirt",
    description:
      "Kaos polo berkerah custom untuk seragam panitia, tim, dan komunitas. Tersedia order satuan maupun partai besar/lusinan.",
    price: 0,
    priceGrosir: 0,
    grosirMin: 12,
    minimum: 1,
    days: 5,
    imageUrl: "/images/gallery/polo-ptsl.jpg",
    variants: [],
  },
  {
    slug: "kaos-lengan-panjang",
    name: "Kaos Lengan Panjang",
    category: "Kaos & Atasan",
    kind: "shirt",
    description:
      "Kaos lengan panjang bahan Cotton Combed 24s/30s dengan sablon DTF atau Plastisol/Rubber. Konsultasikan spesifikasi untuk penawaran.",
    price: 0,
    priceGrosir: 0,
    grosirMin: 12,
    minimum: 1,
    days: 5,
    imageUrl: "",
    variants: [],
  },
  {
    slug: "topi-trucker",
    name: "Topi Trucker",
    category: "Merchandise",
    kind: "cap",
    description: "Topi trucker custom untuk merchandise komunitas dan identitas brand kamu.",
    price: 45000,
    priceGrosir: 35000,
    grosirMin: 12,
    minimum: 1,
    days: 3,
    imageUrl: "/__l5e/assets-v1/36d3e368-2358-4f3e-ae35-3a363b40353b/schizo-cap.png",
    variants: [],
  },
  {
    slug: "mug-keramik",
    name: "Mug Keramik",
    category: "Merchandise",
    kind: "mug",
    description: "Mug keramik dengan desain personal. Pilihan untuk hadiah dan merchandise.",
    price: 25000,
    priceGrosir: 15000,
    grosirMin: 12,
    minimum: 1,
    days: 3,
    imageUrl: "/__l5e/assets-v1/60917789-97c8-44a2-9f97-aa0321e4d103/schizo-mug.png",
    variants: [
      { group: "Packaging", label: "Tanpa Box", price: 0 },
      { group: "Packaging", label: "Pakai Box Putih Polos", price: 5000 },
    ],
  },
  {
    slug: "totebag-canvas",
    name: "Totebag Canvas",
    category: "Outerwear & Tas",
    kind: "other",
    description: "Totebag canvas custom. Hubungi kami untuk penawaran sesuai spesifikasi.",
    price: 0,
    priceGrosir: 0,
    grosirMin: 12,
    minimum: 1,
    days: 3,
    imageUrl: "/images/products/totebag-canvas.png",
    variants: [],
  },
  {
    slug: "totebag-spunbond",
    name: "Totebag Spunbond",
    category: "Outerwear & Tas",
    kind: "other",
    description:
      "Tas spunbond custom untuk seminar, event, dan souvenir. Tersedia order satuan maupun partai besar/lusinan.",
    price: 0,
    priceGrosir: 0,
    grosirMin: 12,
    minimum: 1,
    days: 4,
    imageUrl: "/images/products/totebag-spunbond.png",
    variants: [],
  },
  {
    slug: "sablon-saja",
    name: "Sablon Saja (Bawa Kaos Sendiri)",
    category: "Layanan",
    kind: "other",
    description:
      "Layanan cetak sablon DTF maupun Plastisol/Rubber dengan kaos bawaan sendiri. Melayani order satuan hingga partai besar/lusinan.",
    price: 0,
    priceGrosir: 0,
    grosirMin: 12,
    minimum: 1,
    days: 3,
    imageUrl: "/images/gallery/sablon-manual-proses.jpg",
    variants: [],
  },
  {
    slug: "jasa-desain",
    name: "Jasa Desain Custom",
    category: "Layanan",
    kind: "other",
    description:
      "Jasa pembuatan desain grafis, ilustrasi kaos, maupun pecah warna sablon siap cetak untuk kebutuhan personal, komunitas, dan brand.",
    price: 0,
    priceGrosir: 0,
    grosirMin: 1,
    minimum: 1,
    days: 2,
    imageUrl: "/images/gallery/dtf-kebo-landoh.jpg",
    variants: [],
  },
  {
    slug: "produk-custom-lainnya",
    name: "Produk Custom Lainnya",
    category: "Produk Lainnya",
    kind: "other",
    description:
      "Barang custom lain di luar daftar katalog di atas (seperti hoodie, jersey, kemeja PDH, lanyard, atau stiker sesuai kesepakatan). Konsultasikan spesifikasi dengan admin.",
    price: 0,
    priceGrosir: 0,
    grosirMin: 12,
    minimum: 1,
    days: 7,
    imageUrl: "/images/gallery/packing-siap-kirim.jpg",
    variants: [],
  },
];

async function main() {
  await prisma.storeSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      address:
        "Dusun Sekaran RT 01 RW 09, Desa Karangrejo, Kecamatan Grobogan, Kabupaten Grobogan, Jawa Tengah",
    },
  });

  for (const p of products) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    const base = {
      name: p.name,
      category: p.category,
      kind: p.kind,
      description: p.description,
      price: p.price === 0 ? null : p.price,
      priceGrosir: p.priceGrosir === 0 ? null : p.priceGrosir,
      grosirMin: p.grosirMin,
      minimum: p.minimum,
      days: p.days,
      imageUrl: p.imageUrl,
      active: true,
    };
    let productId: string;
    if (existing) {
      const updated = await prisma.product.update({ where: { id: existing.id }, data: base });
      productId = updated.id;
      await prisma.productVariant.deleteMany({ where: { productId } });
    } else {
      const created = await prisma.product.create({ data: { slug: p.slug, ...base } });
      productId = created.id;
    }
    if (p.variants.length) {
      await prisma.productVariant.createMany({
        data: p.variants.map((v, i) => ({
          productId,
          groupName: v.group,
          label: v.label,
          price: v.price,
          sortOrder: i,
        })),
      });
    }
  }

  const adminEmail = "iqbalcholvin03@gmail.com";
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: hashPassword("admin12345"),
        role: "admin",
        profile: { create: { fullName: "Admin Schizo" } },
      },
    });
    console.log(`Admin dibuat: ${adminEmail} / admin12345 (ganti password setelah login)`);
  }

  console.log("Seed selesai.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
