import { createServerFn } from "@tanstack/react-start";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { prisma } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { estimateOf } from "@/lib/store/model";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB

export const adminUploadProductImage = createServerFn({ method: "POST" })
  .inputValidator((data: { base64: string; mimeType: string; fileName: string }) => data)
  .handler(async ({ data }) => {
    const admin = await requireAdmin();

    if (!["image/jpeg", "image/png"].includes(data.mimeType)) {
      throw new Error("Hanya JPG dan PNG yang diizinkan");
    }

    const buffer = Buffer.from(data.base64, "base64");

    if (buffer.byteLength > MAX_IMAGE_SIZE) {
      throw new Error("Ukuran foto melebihi 10 MB");
    }

    // Verify magic bytes
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng =
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    if (!isJpeg && !isPng) {
      throw new Error("Hanya JPG dan PNG yang diizinkan");
    }

    const ext = isPng ? "png" : "jpg";
    const fileName = `${randomUUID()}.${ext}`;
    const relDir = `uploads/${admin.id}`;
    const absDir = join(process.cwd(), "public", relDir);
    await mkdir(absDir, { recursive: true });
    await writeFile(join(absDir, fileName), buffer);

    return { path: `/${relDir}/${fileName}` };
  });

type VariantInput = { group: string; label: string; price: number };

export const adminListProducts = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const products = await prisma.product.findMany({
    include: { variants: true },
    orderBy: { name: "asc" },
  });
  return products;
});

export const adminSaveProduct = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      id: string | null;
      slug: string;
      name: string;
      category: string;
      kind: string;
      description: string;
      price: number | null;
      priceGrosir: number | null;
      grosirMin: number;
      minimum: number;
      days: number;
      imageUrl: string;
      active: boolean;
      variants: VariantInput[];
    }) => data,
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { id, variants, ...rest } = data;
    return prisma.$transaction(async (tx) => {
      let productId = id;
      if (productId) {
        await tx.product.update({ where: { id: productId }, data: rest });
        await tx.productVariant.deleteMany({ where: { productId } });
      } else {
        const created = await tx.product.create({ data: rest });
        productId = created.id;
      }
      if (variants.length) {
        await tx.productVariant.createMany({
          data: variants.map((v, i) => ({
            productId: productId!,
            groupName: v.group,
            label: v.label,
            price: Math.max(0, Math.round(v.price)),
            sortOrder: i,
          })),
        });
      }
      return { id: productId };
    });
  });

export const adminDeleteProduct = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    await requireAdmin();
    const used = await prisma.cartItem.count({ where: { productId: data.id } });
    if (used > 0) throw new Error("Produk dipakai di keranjang. Nonaktifkan saja.");
    await prisma.product.delete({ where: { id: data.id } });
    return { ok: true };
  });

export const adminUpdateSettings = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      name: string;
      whatsapp: string;
      address: string;
      hours: string;
      bank: string;
      bankAccount: string;
      bankOwner: string;
      shippingFee: number | null;
    }) => data,
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    await prisma.storeSetting.upsert({
      where: { id: 1 },
      update: data,
      create: { id: 1, ...data },
    });
    return { ok: true };
  });

export const adminOrderAction = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      id: string;
      action: "approve" | "reject" | "ready" | "collect" | "shipping";
      reason?: string;
      token?: string;
      shipping?: number;
      tracking?: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const order = await prisma.order.findUnique({ where: { id: data.id } });
    if (!order) throw new Error("Pesanan tidak ditemukan");

    if (data.action === "approve") {
      if (!order.proofPath) throw new Error("Belum ada bukti transfer");
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "LUNAS",
          verifiedAt: new Date(),
          verifiedById: admin.id,
          rejectionReason: null,
        },
      });
    } else if (data.action === "reject") {
      const reason = (data.reason ?? "").trim();
      if (reason.length < 3) throw new Error("Alasan penolakan wajib diisi");
      if (order.paymentStatus === "LUNAS") throw new Error("Pembayaran sudah lunas");
      await prisma.order.update({
        where: { id: order.id },
        data: { rejectionReason: reason, proofSubmittedAt: null },
      });
    } else if (data.action === "ready") {
      if (order.delivery !== "pickup" || order.paymentStatus !== "LUNAS" || order.pickedUpAt)
        throw new Error("Pesanan tidak memenuhi syarat pengambilan");
      await prisma.order.update({
        where: { id: order.id },
        data: { pickupReady: true, pickupToken: order.pickupToken ?? crypto.randomUUID() },
      });
    } else if (data.action === "collect") {
      if (
        order.delivery !== "pickup" ||
        order.paymentStatus !== "LUNAS" ||
        !order.pickupReady ||
        order.pickedUpAt ||
        !data.token ||
        data.token !== order.pickupToken
      )
        throw new Error("Kode pengambilan tidak valid atau sudah digunakan");
      await prisma.order.update({
        where: { id: order.id },
        data: { pickedUpAt: new Date(), pickedUpBy: admin.id, pickupToken: null },
      });
    } else if (data.action === "shipping") {
      if (order.delivery !== "shipping") throw new Error("Pesanan ini bukan ekspedisi");
      const shipping = Math.max(0, Math.round(data.shipping ?? 0));
      const tracking = (data.tracking ?? "").trim();
      if (!Number.isInteger(shipping)) throw new Error("Nominal ongkir tidak valid");
      if (tracking && !/^[A-Za-z0-9-]{4,40}$/.test(tracking))
        throw new Error("Nomor resi tidak valid");
      await prisma.order.update({
        where: { id: order.id },
        data: { shipping, trackingNumber: tracking },
      });
    } else {
      throw new Error("Tindakan tidak valid");
    }
    return { ok: true };
  });

export const adminListCustomers = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const profiles = await prisma.profile.findMany({
    orderBy: { fullName: "asc" },
    take: 200,
    include: { user: { select: { email: true, role: true } } },
  });
  return profiles;
});

/** Estimasi hari untuk tampilan (tidak butuh auth). */
export const getEstimate = createServerFn({ method: "GET" })
  .inputValidator((data: { quantity: number }) => data)
  .handler(({ data }) => estimateOf(data.quantity));
