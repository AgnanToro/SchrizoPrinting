import type { Product as PrismaProduct, ProductVariant as PrismaVariant } from "@prisma/client";
import type { Product, VariantGroup } from "@/lib/store/model";

export type ProductWithVariants = PrismaProduct & { variants: PrismaVariant[] };

export function groupVariants(variants: PrismaVariant[]): VariantGroup[] {
  const groups = new Map<string, VariantGroup>();
  for (const v of [...variants].sort((a, b) => a.sortOrder - b.sortOrder)) {
    let grp = groups.get(v.groupName);
    if (!grp) {
      grp = { group: v.groupName, options: [] };
      groups.set(v.groupName, grp);
    }
    grp.options.push({ label: v.label, price: v.price });
  }
  return [...groups.values()];
}

export function toProductSerializable(p: ProductWithVariants): Product {
  const { variants, ...rest } = p;
  return {
    ...rest,
    variantGroups: groupVariants(variants),
    variants,
  };
}
