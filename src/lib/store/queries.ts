import { queryOptions } from "@tanstack/react-query";
import { getCatalog } from "./catalog.functions";
import { getCart, getOrders, getProfile } from "@/lib/fns/store";
import { me } from "@/lib/fns/auth.functions";

export const catalogQuery = queryOptions({
  queryKey: ["catalog"],
  queryFn: () => getCatalog(),
  staleTime: 30000,
});

export const cartQuery = queryOptions({
  queryKey: ["cart"],
  queryFn: () => getCart(),
});

export const ordersQuery = queryOptions({
  queryKey: ["orders"],
  queryFn: () => getOrders(),
});

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: () => getProfile(),
});

export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: () => me(),
});

export async function adminCheck() {
  const { user } = await me();
  return user?.role === "admin";
}
