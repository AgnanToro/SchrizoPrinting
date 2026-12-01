import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Save, X, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminNav } from "@/components/store/dashboard-nav";
import { TablePagination } from "@/components/store/table-pagination";
import {
  adminListCustomers,
  adminSaveCustomer,
  adminDeleteCustomer,
} from "@/lib/fns/admin";
import { metadata } from "@/lib/store/model";

const customersQuery = queryOptions({
  queryKey: ["admin-customers"],
  queryFn: () => adminListCustomers(),
});

export const Route = createFileRoute("/_authenticated/admin/customers")({
  head: () => metadata("Pelanggan", "Kelola daftar profil, kontak, dan peran akun Schizo ScreenPrinting."),
  loader: ({ context }) => context.queryClient.ensureQueryData(customersQuery),
  component: Customers,
});

type CustomerForm = {
  userId: string | null;
  email: string;
  fullName: string;
  whatsapp: string;
  address: string;
  role: "admin" | "customer";
  password: string;
};

const emptyForm: CustomerForm = {
  userId: null,
  email: "",
  fullName: "",
  whatsapp: "",
  address: "",
  role: "customer",
  password: "",
};

function Customers() {
  const { data } = useSuspenseQuery(customersQuery);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "customer" | "admin">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [form, setForm] = useState<CustomerForm | null>(null);
  const [busy, setBusy] = useState(false);

  const qc = useQueryClient();
  const saveFn = useServerFn(adminSaveCustomer);
  const deleteFn = useServerFn(adminDeleteCustomer);

  const filtered = data.filter((p) => {
    const matchesRole = roleFilter === "all" || p.user.role === roleFilter;
    const matchesSearch = `${p.fullName} ${p.whatsapp} ${p.user.email} ${p.address}`
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesRole && matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  function startEdit(p: (typeof data)[number]) {
    setForm({
      userId: p.userId,
      email: p.user.email,
      fullName: p.fullName,
      whatsapp: p.whatsapp,
      address: p.address,
      role: p.user.role,
      password: "",
    });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      await saveFn({
        data: {
          userId: form.userId,
          email: form.email,
          fullName: form.fullName,
          whatsapp: form.whatsapp,
          address: form.address,
          role: form.role,
          ...(form.password ? { password: form.password } : {}),
        },
      });
      toast.success(form.userId ? "Data pelanggan diperbarui" : "Pelanggan baru ditambahkan");
      setForm(null);
      await qc.invalidateQueries({ queryKey: ["admin-customers"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan pelanggan");
    } finally {
      setBusy(false);
    }
  }

  async function remove(p: (typeof data)[number]) {
    if (!window.confirm(`Hapus akun ${p.fullName || p.user.email}?`)) return;
    try {
      await deleteFn({ data: { userId: p.userId } });
      toast.success("Akun dihapus");
      await qc.invalidateQueries({ queryKey: ["admin-customers"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus akun");
    }
  }

  return (
    <section className="section">
      <div className="wrap">
        <div className="section-header">
          <h1 className="display text-5xl">PELANGGAN.</h1>
          <Button onClick={() => setForm({ ...emptyForm })}>
            <Plus />
            Tambah Akun
          </Button>
        </div>
        <AdminNav />

        {form && (
          <form
            className="max-w-3xl border-t border-b border-border py-7 mb-8"
            onSubmit={(e) => void save(e)}
          >
            <div className="section-header">
              <h2 className="display text-3xl">{form.userId ? "EDIT AKUN" : "AKUN BARU"}</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Tutup editor"
                onClick={() => setForm(null)}
              >
                <X />
              </Button>
            </div>
            <div className="field-grid">
              <div className="field-group">
                <label className="form-label" htmlFor="cust-name">
                  Nama lengkap
                </label>
                <input
                  id="cust-name"
                  className="field"
                  required
                  minLength={2}
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="cust-email">
                  Email
                </label>
                <input
                  id="cust-email"
                  type="email"
                  className="field"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="cust-wa">
                  WhatsApp
                </label>
                <input
                  id="cust-wa"
                  className="field"
                  value={form.whatsapp}
                  onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                  placeholder="08..."
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="cust-role">
                  Peran akun
                </label>
                <select
                  id="cust-role"
                  className="field"
                  value={form.role}
                  onChange={(e) =>
                    setForm({ ...form, role: e.target.value as "admin" | "customer" })
                  }
                >
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="field-group">
              <label className="form-label" htmlFor="cust-addr">
                Alamat pengiriman
              </label>
              <textarea
                id="cust-addr"
                className="field"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="form-label" htmlFor="cust-pass">
                {form.userId ? "Password baru (kosongkan jika tidak diubah)" : "Password"}
              </label>
              <input
                id="cust-pass"
                type="password"
                className="field"
                required={!form.userId}
                minLength={form.userId ? 0 : 6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <Button disabled={busy}>
              <Save />
              {busy ? "Menyimpan..." : "Simpan Akun"}
            </Button>
          </form>
        )}

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <label className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 !h-4 !w-4 text-muted-foreground pointer-events-none" />
            <input
              className="field !pl-12"
              aria-label="Cari pelanggan"
              placeholder="Cari nama, email, atau WhatsApp..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <select
            aria-label="Filter peran"
            className="field !w-auto"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as "all" | "customer" | "admin");
              setPage(1);
            }}
          >
            <option value="all">Semua Peran</option>
            <option value="customer">Customer</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama pelanggan</th>
                <th>Email</th>
                <th>Peran</th>
                <th>WhatsApp</th>
                <th>Alamat pengiriman</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {paginated.map((p) => (
                <tr key={p.id}>
                  <td>{p.fullName || "Belum diisi"}</td>
                  <td>{p.user.email}</td>
                  <td>
                    <span className={`status ${p.user.role === "admin" ? "paid" : ""}`}>
                      {p.user.role}
                    </span>
                  </td>
                  <td>{p.whatsapp || "—"}</td>
                  <td>{p.address || "—"}</td>
                  <td>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title={`Edit ${p.fullName || p.user.email}`}
                        aria-label={`Edit ${p.fullName || p.user.email}`}
                        onClick={() => startEdit(p)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title={`Hapus ${p.fullName || p.user.email}`}
                        aria-label={`Hapus ${p.fullName || p.user.email}`}
                        onClick={() => void remove(p)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <TablePagination
          total={filtered.length}
          page={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </section>
  );
}
