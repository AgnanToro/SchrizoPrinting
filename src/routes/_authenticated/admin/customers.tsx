import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminNav } from "@/components/store/dashboard-nav";
import { adminListCustomers } from "@/lib/fns/admin";
import { metadata } from "@/lib/store/model";
import { Search } from "lucide-react";

const customersQuery = queryOptions({
  queryKey: ["admin-customers"],
  queryFn: () => adminListCustomers(),
});

export const Route = createFileRoute("/_authenticated/admin/customers")({
  head: () => metadata("Pelanggan", "Daftar profil dan kontak pelanggan Schizo ScreenPrinting."),
  loader: ({ context }) => context.queryClient.ensureQueryData(customersQuery),
  component: Customers,
});

function Customers() {
  const { data } = useSuspenseQuery(customersQuery);
  const [search, setSearch] = useState("");
  return (
    <section className="section">
      <div className="wrap">
        <h1 className="display text-5xl">PELANGGAN.</h1>
        <AdminNav />
        <label className="relative block max-w-sm mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 !h-4 !w-4 text-muted-foreground pointer-events-none" />
          <input
            className="field !pl-12"
            aria-label="Cari pelanggan"
            placeholder="Cari nama atau WhatsApp..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama pelanggan</th>
                <th>Email</th>
                <th>WhatsApp</th>
                <th>Alamat pengiriman</th>
              </tr>
            </thead>
            <tbody>
              {data
                .filter((p) =>
                  `${p.fullName} ${p.whatsapp} ${p.user.email}`
                    .toLowerCase()
                    .includes(search.toLowerCase()),
                )
                .map((p) => (
                  <tr key={p.id}>
                    <td>{p.fullName || "Belum diisi"}</td>
                    <td>{p.user.email}</td>
                    <td>{p.whatsapp || "—"}</td>
                    <td>{p.address || "—"}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <p className="helper mt-5">Menampilkan maksimal 200 pelanggan.</p>
      </div>
    </section>
  );
}
