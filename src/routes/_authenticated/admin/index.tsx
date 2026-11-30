import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AdminNav } from "@/components/store/dashboard-nav";
import { ordersQuery } from "@/lib/store/queries";
import { metadata, rupiah } from "@/lib/store/model";
export const Route = createFileRoute("/_authenticated/admin/")({
  head: () =>
    metadata(
      "Dashboard Admin",
      "Ringkasan pesanan, pembayaran dan pengambilan Schizo ScreenPrinting.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(ordersQuery),
  component: AdminDashboard,
});
function AdminDashboard() {
  const { data: orders } = useSuspenseQuery(ordersQuery);
  const paid = orders.filter((o) => o.paymentStatus === "LUNAS");
  return (
    <section className="section">
      <div className="wrap">
        <span className="eyebrow text-primary">SCHIZO WORKSPACE</span>
        <h1 className="display text-5xl mt-3">DASHBOARD ADMIN.</h1>
        <AdminNav />
        <div className="stats-grid">
          {[
            { label: "Total pesanan", value: orders.length },
            { label: "Pembayaran lunas", value: paid.length },
            { label: "Belum lunas", value: orders.length - paid.length },
            {
              label: "Menunggu verifikasi",
              value: orders.filter((o) => o.paymentStatus === "BELUM_LUNAS" && o.proofSubmittedAt)
                .length,
            },
            {
              label: "Total transaksi lunas",
              value: rupiah(paid.reduce((s, o) => s + o.total, 0)),
            },
            {
              label: "Total belum lunas",
              value: rupiah(
                orders
                  .filter((o) => o.paymentStatus === "BELUM_LUNAS")
                  .reduce((s, o) => s + o.total, 0),
              ),
            },
            {
              label: "Siap diambil",
              value: orders.filter((o) => o.pickupReady && !o.pickedUpAt).length,
            },
            { label: "Sudah diambil", value: orders.filter((o) => o.pickedUpAt).length },
          ].map((s) => (
            <div className="stat" key={s.label}>
              <span>{s.label}</span>
              <strong>{s.value}</strong>
            </div>
          ))}
        </div>
        <div className="section-header mt-10">
          <h2 className="display text-3xl">PESANAN TERBARU</h2>
          <Link to="/admin/orders" className="section-link">
            Semua pesanan →
          </Link>
        </div>
        <div className="order-list">
          {orders.slice(0, 5).map((o) => (
            <div className="order-row" key={o.id}>
              <div>
                <h3>{o.orderNumber}</h3>
                <p>{o.customerName}</p>
              </div>
              <strong>{rupiah(o.total)}</strong>
              <span className={`status ${o.paymentStatus === "LUNAS" ? "paid" : "unpaid"}`}>
                {o.paymentStatus.replace("_", " ")}
              </span>
            </div>
          ))}
          {!orders.length && <p className="helper py-8">Belum ada pesanan.</p>}
        </div>
        <p className="helper mt-4">Ringkasan menampilkan 200 pesanan terbaru.</p>
      </div>
    </section>
  );
}
