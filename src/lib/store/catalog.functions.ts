import { createServerFn } from "@tanstack/react-start";
import { prisma } from "@/server/db";
import { toProductSerializable } from "@/server/products";
import type { Product, Settings } from "@/lib/store/model";

export const getCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const [products, settings] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      include: { variants: true },
      orderBy: { name: "asc" },
    }),
    prisma.storeSetting.findUnique({ where: { id: 1 } }),
  ]);
  return {
    products: products.map(toProductSerializable) as Product[],
    settings: settings as Settings,
  };
});
