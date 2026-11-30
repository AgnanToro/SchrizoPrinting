import { createServerFn } from "@tanstack/react-start";
import { prisma } from "@/server/db";
import { toProductSerializable } from "@/server/products";
import { requireUser } from "@/server/auth";
import { unitPriceOf, estimateOf, type Product } from "@/lib/store/model";

export type CartLine = {
  id: string;
  quantity: number;
  specs: Record<string, string>;
  variantLabel: string;
  variantPrice: number;
  designPath: string | null;
  product: Product;
};

export const getCart = createServerFn({ method: "GET" }).handler(async () => {
  const user = await requireUser();
  const items = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: { include: { variants: true } } },
    orderBy: { createdAt: "asc" },
  });
  return items.map<CartLine>((it) => ({
    id: it.id,
    quantity: it.quantity,
    specs: it.specs as Record<string, string>,
    variantLabel: it.variantLabel,
    variantPrice: it.variantPrice,
    designPath: it.designPath,
    product: toProductSerializable(it.product),
  }));
});

export const addToCart = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      productId: string;
      quantity: number;
      variantLabel: string;
      variantPrice: number;
      specs: Record<string, string>;
      designPath: string | null;
    }) => data,
  )
  .handler(async ({ data }) => {
    const user = await requireUser();
    const product = await prisma.product.findUnique({ where: { id: data.productId } });
    if (!product || !product.active || product.price === null)
      throw new Error("Produk tidak tersedia");
    if (
      !Number.isInteger(data.quantity) ||
      data.quantity < product.minimum ||
      data.quantity > 10000
    )
      throw new Error(`Minimum order ${product.minimum} pcs`);
    if (data.designPath && !data.designPath.startsWith(user.id + "/"))
      throw new Error("File desain tidak valid");
    await prisma.cartItem.create({
      data: {
        userId: user.id,
        productId: product.id,
        quantity: data.quantity,
        variantLabel: data.variantLabel || "Standar",
        variantPrice: Math.max(0, Math.round(data.variantPrice)),
        specs: data.specs,
        designPath: data.designPath,
      },
    });
    return { ok: true };
  });

export const removeCartItem = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const user = await requireUser();
    await prisma.cartItem.deleteMany({ where: { id: data.id, userId: user.id } });
    return { ok: true };
  });

export const checkoutCart = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      name: string;
      whatsapp: string;
      delivery: "pickup" | "shipping";
      address: string;
      courier: string;
      notes: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    const user = await requireUser();
    if (data.name.trim().length < 2 || !/^[+0-9 -]{9,20}$/.test(data.whatsapp))
      throw new Error("Informasi pemesan tidak valid");
    if (data.delivery !== "pickup" && data.delivery !== "shipping")
      throw new Error("Metode pengiriman tidak valid");

    const settings = await prisma.storeSetting.findUnique({ where: { id: 1 } });
    let shipping = 0;
    if (data.delivery === "shipping") {
      if (data.address.trim().length < 10) throw new Error("Alamat pengiriman minimal 10 karakter");
      if (settings?.shippingFee == null)
        throw new Error(
          "Ongkir perlu dikonfirmasi admin. Hubungi WhatsApp atau pilih ambil di workshop.",
        );
      shipping = settings.shippingFee;
    }

    const result = await prisma.$transaction(async (tx) => {
      const cart = await tx.cartItem.findMany({
        where: { userId: user.id },
        include: { product: true },
        orderBy: { createdAt: "asc" },
      });
      if (!cart.length) throw new Error("Keranjang kosong");

      let subtotal = 0;
      let extras = 0;
      let maxQty = 0;
      const lineItems = [];
      for (const c of cart) {
        const p = c.product;
        if (!p.active || p.price === null) throw new Error("Harga atau jumlah produk tidak valid");
        if (!Number.isInteger(c.quantity) || c.quantity < p.minimum || c.quantity > 10000)
          throw new Error("Harga atau jumlah produk tidak valid");
        if (c.designPath && !c.designPath.startsWith(user.id + "/"))
          throw new Error("File desain tidak valid");
        const unit = unitPriceOf(p, c.quantity);
        subtotal += unit * c.quantity;
        extras += c.variantPrice * c.quantity;
        maxQty = Math.max(maxQty, c.quantity);
        lineItems.push({
          product_id: p.id,
          name: p.name,
          quantity: c.quantity,
          price: unit,
          extra: c.variantPrice,
          variant: c.variantLabel,
          specs: c.specs,
          design_path: c.designPath,
        });
      }

      const estimate = estimateOf(maxQty);
      const seq = await tx.order.count();
      const orderNumber = `SCZ-${new Date().getFullYear()}-${String(seq + 1).padStart(5, "0")}`;

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: user.id,
          customerName: data.name.trim(),
          whatsapp: data.whatsapp.trim(),
          address: data.delivery === "shipping" ? data.address.trim() : "",
          delivery: data.delivery,
          courier: data.courier,
          notes: data.notes,
          items: lineItems,
          subtotal,
          extras,
          shipping,
          total: subtotal + extras + shipping,
          estimateDays: estimate,
        },
      });
      await tx.cartItem.deleteMany({ where: { userId: user.id } });
      return order;
    });

    return { id: result.id };
  });

export const getOrders = createServerFn({ method: "GET" }).handler(async () => {
  const user = await requireUser();
  const where = user.role === "admin" ? {} : { userId: user.id };
  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return orders;
});

export const getProfile = createServerFn({ method: "GET" }).handler(async () => {
  const user = await requireUser();
  const profile = await prisma.profile.findUnique({ where: { userId: user.id } });
  return {
    id: user.id,
    fullName: profile?.fullName ?? "",
    whatsapp: profile?.whatsapp ?? "",
    address: profile?.address ?? "",
    isAdmin: user.role === "admin",
  };
});

export const updateProfile = createServerFn({ method: "POST" })
  .inputValidator((data: { fullName: string; whatsapp: string; address: string }) => data)
  .handler(async ({ data }) => {
    const user = await requireUser();
    await prisma.profile.upsert({
      where: { userId: user.id },
      update: { fullName: data.fullName, whatsapp: data.whatsapp, address: data.address },
      create: {
        userId: user.id,
        fullName: data.fullName,
        whatsapp: data.whatsapp,
        address: data.address,
      },
    });
    return { ok: true };
  });

export const submitProof = createServerFn({ method: "POST" })
  .inputValidator((data: { orderId: string; path: string }) => data)
  .handler(async ({ data }) => {
    const user = await requireUser();
    if (!data.path.startsWith(user.id + "/")) throw new Error("Bukti tidak valid");
    const order = await prisma.order.findFirst({
      where: { id: data.orderId, userId: user.id },
    });
    if (!order) throw new Error("Pesanan tidak tersedia");
    if (order.paymentStatus === "LUNAS") throw new Error("Pesanan sudah lunas");
    await prisma.order.update({
      where: { id: order.id },
      data: {
        proofPath: data.path,
        proofSubmittedAt: new Date(),
        rejectionReason: null,
      },
    });
    return { ok: true };
  });
