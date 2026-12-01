import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useRef, useEffect, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Search, Check, X, FileText, PackageCheck, ScanLine, CameraOff, Truck, Trash2, Pencil, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminNav } from "./dashboard-nav";
import { TablePagination } from "./table-pagination";
import { ordersQuery } from "@/lib/store/queries";
import { adminOrderAction, adminDeleteOrder, adminUpdateOrder } from "@/lib/fns/admin";
import { rupiah, dateLabel, itemsOf, canCollect, type Order } from "@/lib/store/model";

export function AdminOrders({ mode = "orders" }: { mode?: "orders" | "payments" | "pickup" }) {
  const { data: orders } = useSuspenseQuery(ordersQuery);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "BELUM_LUNAS" | "LUNAS">("all");
  const [deliveryFilter, setDeliveryFilter] = useState<"all" | "pickup" | "shipping">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Order | null>(null);
  const [reason, setReason] = useState("");
  const [token, setToken] = useState("");
  const [shippingFee, setShippingFee] = useState("");
  const [tracking, setTracking] = useState("");
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [proofUrl, setProofUrl] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const qc = useQueryClient();
  const actionFn = useServerFn(adminOrderAction);
  const deleteFn = useServerFn(adminDeleteOrder);
  const updateFn = useServerFn(adminUpdateOrder);
  const current = orders.find((o) => o.id === selected?.id) ?? selected;
  const [editing, setEditing] = useState<{
    id: string;
    orderNumber: string;
    customerName: string;
    whatsapp: string;
    address: string;
    delivery: "pickup" | "shipping";
    courier: string;
    notes: string;
    estimateDays: string;
    paymentStatus: "BELUM_LUNAS" | "LUNAS";
    shipping: number;
    shippingPaid: boolean;
    trackingNumber: string;
  } | null>(null);

  useEffect(() => {
    return () => stopRef.current?.();
  }, []);

  useEffect(() => {
    if (!scanning || !videoRef.current) return;
    let disposed = false;
    void import("@zxing/browser")
      .then(async ({ BrowserQRCodeReader }) => {
        const reader = new BrowserQRCodeReader();
        const controls = await reader.decodeFromVideoDevice(
          undefined,
          videoRef.current ?? undefined,
          (result) => {
            if (result) {
              setToken(result.getText());
              setScanning(false);
              stopRef.current?.();
            }
          },
        );
        if (disposed) controls.stop();
        else stopRef.current = () => controls.stop();
      })
      .catch(() => {
        toast.error("Kamera tidak dapat dibuka. Izinkan kamera atau masukkan kode pengambilan.");
        setScanning(false);
      });
    return () => {
      disposed = true;
      stopRef.current?.();
    };
  }, [scanning]);

  function viewFile(path: string, inline = false) {
    const url = `/uploads/${path}`;
    if (inline) setProofUrl(url);
    else window.open(url, "_blank", "noopener,noreferrer");
  }

  async function action(type: "approve" | "reject" | "ready" | "collect" | "shipping") {
    if (!current) return;
    if (type === "reject" && reason.trim().length < 3) {
      toast.error("Alasan penolakan wajib diisi");
      return;
    }
    if (type === "collect" && !canCollect(current, token.trim())) {
      toast.error("Kode tidak cocok, pembayaran belum lunas, atau barang sudah diambil.");
      return;
    }
    if (type === "shipping" && shippingFee.trim() === "") {
      toast.error("Isi nominal ongkir (isi 0 jika COD / dibayar penerima).");
      return;
    }
    setBusy(true);
    try {
      await actionFn({
        data: {
          id: current.id,
          action: type,
          reason,
          ...(type === "collect" ? { token: token.trim() } : {}),
          ...(type === "shipping"
            ? { shipping: Number(shippingFee), tracking: tracking.trim() }
            : {}),
        },
      });
      toast.success(
        type === "approve"
          ? "Pembayaran disetujui"
          : type === "reject"
            ? "Bukti ditolak dengan alasan"
            : type === "ready"
              ? "Bukti pengambilan diaktifkan"
              : type === "shipping"
                ? "Ongkir & resi disimpan"
                : "Pengambilan dikonfirmasi",
      );
      await qc.invalidateQueries({ queryKey: ["orders"] });
      setReason("");
      setToken("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal");
    } finally {
      setBusy(false);
    }
  }

  async function removeOrder(o: Order) {
    if (!window.confirm(`Hapus pesanan ${o.orderNumber} (${o.customerName})?`)) return;
    try {
      await deleteFn({ data: { id: o.id } });
      toast.success("Pesanan dihapus");
      if (selected?.id === o.id) setSelected(null);
      if (editing?.id === o.id) setEditing(null);
      await qc.invalidateQueries({ queryKey: ["orders"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus pesanan");
    }
  }

  function startEditOrder(o: Order) {
    setEditing({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      whatsapp: o.whatsapp,
      address: o.address,
      delivery: o.delivery as "pickup" | "shipping",
      courier: o.courier,
      notes: o.notes,
      estimateDays: o.estimateDays,
      paymentStatus: o.paymentStatus as "BELUM_LUNAS" | "LUNAS",
      shipping: o.shipping,
      shippingPaid: o.shippingPaid,
      trackingNumber: o.trackingNumber,
    });
  }

  async function saveOrder(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await updateFn({
        data: {
          id: editing.id,
          customerName: editing.customerName,
          whatsapp: editing.whatsapp,
          address: editing.address,
          delivery: editing.delivery,
          courier: editing.courier,
          notes: editing.notes,
          estimateDays: editing.estimateDays,
          paymentStatus: editing.paymentStatus,
          shipping: Number(editing.shipping) || 0,
          shippingPaid: editing.shippingPaid,
          trackingNumber: editing.trackingNumber,
        },
      });
      toast.success(`Pesanan ${editing.orderNumber} diperbarui`);
      setEditing(null);
      await qc.invalidateQueries({ queryKey: ["orders"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memperbarui pesanan");
    } finally {
      setBusy(false);
    }
  }

  const filtered = orders.filter(
    (o) =>
      (mode === "payments"
        ? o.paymentStatus === "BELUM_LUNAS" && !!o.proofSubmittedAt
        : mode === "pickup"
          ? o.delivery === "pickup"
          : true) &&
      (statusFilter === "all" || o.paymentStatus === statusFilter) &&
      (deliveryFilter === "all" || o.delivery === deliveryFilter) &&
      `${o.orderNumber} ${o.customerName} ${o.whatsapp}`.toLowerCase().includes(search.toLowerCase()),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <section className="section">
      <div className="wrap">
        <h1 className="display text-5xl">
          {mode === "payments"
            ? "VERIFIKASI PEMBAYARAN."
            : mode === "pickup"
              ? "PENGAMBILAN BARANG."
              : "KELOLA PESANAN."}
        </h1>
        <AdminNav />
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <label className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 !h-4 !w-4 text-muted-foreground pointer-events-none" />
            <input
              aria-label="Cari pesanan"
              placeholder="Nomor pesanan, nama, atau WhatsApp..."
              className="field !pl-12"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </label>
          {mode === "orders" && (
            <>
              <select
                aria-label="Filter status pembayaran"
                className="field !w-auto"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as "all" | "BELUM_LUNAS" | "LUNAS");
                  setPage(1);
                }}
              >
                <option value="all">Semua Status</option>
                <option value="BELUM_LUNAS">Belum Lunas</option>
                <option value="LUNAS">Lunas</option>
              </select>
              <select
                aria-label="Filter penerimaan"
                className="field !w-auto"
                value={deliveryFilter}
                onChange={(e) => {
                  setDeliveryFilter(e.target.value as "all" | "pickup" | "shipping");
                  setPage(1);
                }}
              >
                <option value="all">Semua Penerimaan</option>
                <option value="pickup">Workshop</option>
                <option value="shipping">Ekspedisi</option>
              </select>
            </>
          )}
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Pesanan</th>
                <th>Pelanggan</th>
                <th>Total</th>
                <th>Pembayaran</th>
                <th>{mode === "pickup" ? "Pengambilan" : "Penerimaan"}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {paginated.map((o) => (
                <tr key={o.id}>
                  <td>
                    <strong>{o.orderNumber}</strong>
                    <p className="helper">{dateLabel(o.createdAt)}</p>
                  </td>
                  <td>
                    {o.customerName}
                    <p className="helper">{o.whatsapp}</p>
                  </td>
                  <td>{rupiah(o.total)}</td>
                  <td>
                    <span className={`status ${o.paymentStatus === "LUNAS" ? "paid" : "unpaid"}`}>
                      {o.paymentStatus.replace("_", " ")}
                    </span>
                  </td>
                  <td>
                    {mode === "pickup"
                      ? o.pickedUpAt
                        ? "Sudah diambil"
                        : o.pickupReady
                          ? "Siap diambil"
                          : "Belum siap"
                      : o.delivery === "pickup"
                        ? "Workshop"
                        : "Ekspedisi"}
                  </td>
                  <td>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelected(o);
                          setProofUrl("");
                          setReason("");
                          setToken("");
                          setShippingFee(o.shipping ? String(o.shipping) : "");
                          setTracking(o.trackingNumber);
                        }}
                      >
                        Detail
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title={`Edit ${o.orderNumber}`}
                        aria-label={`Edit ${o.orderNumber}`}
                        onClick={() => startEditOrder(o)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title={`Hapus ${o.orderNumber}`}
                        aria-label={`Hapus ${o.orderNumber}`}
                        onClick={() => void removeOrder(o)}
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
        {!filtered.length && (
          <div className="empty-state">
            <PackageCheck />
            <h2 className="display">TIDAK ADA PESANAN.</h2>
            <p>
              {mode === "payments"
                ? "Belum ada pembayaran menunggu verifikasi."
                : "Belum ada pesanan yang sesuai."}
            </p>
          </div>
        )}
        {editing && (
          <form
            className="mt-8 border-t border-b border-border py-7"
            onSubmit={(e) => void saveOrder(e)}
          >
            <div className="section-header">
              <h2 className="display text-3xl">EDIT {editing.orderNumber}</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Tutup editor pesanan"
                onClick={() => setEditing(null)}
              >
                <X />
              </Button>
            </div>
            <div className="field-grid">
              <div className="field-group">
                <label className="form-label" htmlFor="edit-order-name">
                  Nama pemesan
                </label>
                <input
                  id="edit-order-name"
                  className="field"
                  required
                  minLength={2}
                  value={editing.customerName}
                  onChange={(e) => setEditing({ ...editing, customerName: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="edit-order-wa">
                  WhatsApp
                </label>
                <input
                  id="edit-order-wa"
                  className="field"
                  required
                  value={editing.whatsapp}
                  onChange={(e) => setEditing({ ...editing, whatsapp: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="edit-order-delivery">
                  Penerimaan
                </label>
                <select
                  id="edit-order-delivery"
                  className="field"
                  value={editing.delivery}
                  onChange={(e) =>
                    setEditing({ ...editing, delivery: e.target.value as "pickup" | "shipping" })
                  }
                >
                  <option value="pickup">Ambil di Workshop</option>
                  <option value="shipping">Ekspedisi</option>
                </select>
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="edit-order-status">
                  Status pembayaran
                </label>
                <select
                  id="edit-order-status"
                  className="field"
                  value={editing.paymentStatus}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      paymentStatus: e.target.value as "BELUM_LUNAS" | "LUNAS",
                    })
                  }
                >
                  <option value="BELUM_LUNAS">BELUM LUNAS</option>
                  <option value="LUNAS">LUNAS</option>
                </select>
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="edit-order-courier">
                  Kurir
                </label>
                <input
                  id="edit-order-courier"
                  className="field"
                  value={editing.courier}
                  onChange={(e) => setEditing({ ...editing, courier: e.target.value })}
                  disabled={editing.delivery === "pickup"}
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="edit-order-shipping">
                  Ongkir (Rp)
                </label>
                <input
                  id="edit-order-shipping"
                  type="number"
                  min={0}
                  className="field"
                  value={editing.shipping}
                  onChange={(e) => setEditing({ ...editing, shipping: Number(e.target.value) })}
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="edit-order-tracking">
                  Nomor resi
                </label>
                <input
                  id="edit-order-tracking"
                  className="field"
                  value={editing.trackingNumber}
                  onChange={(e) => setEditing({ ...editing, trackingNumber: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="form-label" htmlFor="edit-order-est">
                  Estimasi pengerjaan
                </label>
                <input
                  id="edit-order-est"
                  className="field"
                  value={editing.estimateDays}
                  onChange={(e) => setEditing({ ...editing, estimateDays: e.target.value })}
                  placeholder="cth: 3-5 hari"
                />
              </div>
            </div>
            {editing.delivery === "shipping" && (
              <div className="field-group">
                <label className="form-label" htmlFor="edit-order-addr">
                  Alamat pengiriman
                </label>
                <textarea
                  id="edit-order-addr"
                  className="field"
                  value={editing.address}
                  onChange={(e) => setEditing({ ...editing, address: e.target.value })}
                />
              </div>
            )}
            <div className="field-group">
              <label className="form-label" htmlFor="edit-order-notes">
                Catatan pesanan
              </label>
              <textarea
                id="edit-order-notes"
                className="field"
                value={editing.notes}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-xs mb-5 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.shippingPaid}
                onChange={(e) => setEditing({ ...editing, shippingPaid: e.target.checked })}
              />
              Ongkir sudah lunas / ditanggung pengirim
            </label>
            <Button disabled={busy}>
              <Save />
              {busy ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </form>
        )}
        {current && (
          <div className="mt-8 border-t border-border pt-7">
            <div className="section-header">
              <div>
                <h2 className="display text-3xl">{current.orderNumber}</h2>
                <p className="helper">
                  {current.customerName} · {current.whatsapp}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Tutup detail"
                onClick={() => {
                  setSelected(null);
                  setScanning(false);
                }}
              >
                <X />
              </Button>
            </div>
            <div className="checkout-grid">
              <div>
                <h3 className="font-semibold mb-4">Rincian barang</h3>
                {itemsOf(current.items).map((i, n) => (
                  <div className="cart-line" key={n}>
                    <div>
                      <h3>
                        {i.name} · {i.quantity} pcs
                      </h3>
                      <p>
                        {i.variant} · {Object.values(i.specs).join(" · ")}
                      </p>
                      {i.design_path && (
                        <Button
                          variant="link"
                          size="sm"
                          className="px-0"
                          onClick={() => i.design_path && viewFile(i.design_path)}
                        >
                          <FileText />
                          Lihat File Desain
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                <p className="helper mt-4">
                  {current.delivery === "shipping"
                    ? `${current.courier} · ${current.address}`
                    : "Ambil di workshop"}
                  <br />
                  {current.notes}
                  <br />
                  Estimasi pengerjaan: {current.estimateDays}
                </p>
                <Button asChild variant="outline" className="mt-5">
                  <Link to="/orders/$id" params={{ id: current.id }}>
                    Lihat Struk Digital
                  </Link>
                </Button>
                {current.delivery === "shipping" && (
                  <div className="mt-7">
                    <h3 className="font-semibold mb-4">Input ongkir & resi</h3>
                    <p className="helper mb-4">
                      Isi setelah paket dipacking dan ditimbang. Nominal ongkir ditanggung penerima
                      (COD), isi 0 jika ongkir dibayar langsung di ekspedisi.
                    </p>
                    <label className="form-label" htmlFor="shipping-fee">
                      Nominal ongkir (Rp)
                    </label>
                    <input
                      id="shipping-fee"
                      className="field"
                      type="number"
                      min={0}
                      value={shippingFee}
                      onChange={(e) => setShippingFee(e.target.value)}
                      placeholder="0"
                    />
                    <label className="form-label mt-4" htmlFor="tracking">
                      Nomor resi
                    </label>
                    <input
                      id="tracking"
                      className="field"
                      value={tracking}
                      onChange={(e) => setTracking(e.target.value)}
                      placeholder="Opsional, isi jika sudah dikirim"
                    />
                    <Button
                      className="mt-4"
                      disabled={busy || shippingFee.trim() === ""}
                      onClick={() => void action("shipping")}
                    >
                      <Truck />
                      Simpan Ongkir & Resi
                    </Button>
                  </div>
                )}
                {current.delivery === "pickup" && (
                  <div className="mt-7">
                    <h3 className="font-semibold mb-4">Pengambilan barang</h3>
                    {current.pickedUpAt ? (
                      <p className="helper">Sudah diambil {dateLabel(current.pickedUpAt)}.</p>
                    ) : current.paymentStatus !== "LUNAS" ? (
                      <div className="alert-box">
                        Pembayaran belum lunas. Pengambilan tidak dapat dikonfirmasi.
                      </div>
                    ) : !current.pickupReady ? (
                      <Button disabled={busy} onClick={() => void action("ready")}>
                        <PackageCheck />
                        Tandai Siap Diambil
                      </Button>
                    ) : (
                      <>
                        <label className="form-label" htmlFor="pickup-code">
                          Kode pengambilan dari pelanggan
                        </label>
                        <input
                          id="pickup-code"
                          className="field"
                          value={token}
                          onChange={(e) => setToken(e.target.value)}
                          placeholder="Pindai QR atau masukkan kode"
                        />
                        <div className="flex flex-wrap gap-2 mt-3">
                          <Button variant="outline" onClick={() => setScanning(!scanning)}>
                            {scanning ? <CameraOff /> : <ScanLine />}
                            {scanning ? "Tutup Kamera" : "Pindai QR"}
                          </Button>
                          <Button
                            disabled={busy || !canCollect(current, token.trim())}
                            onClick={() => void action("collect")}
                          >
                            <Check />
                            Konfirmasi Pengambilan
                          </Button>
                        </div>
                        {scanning && (
                          <video
                            ref={videoRef}
                            className="mt-4 w-full max-w-sm rounded"
                            muted
                            playsInline
                          />
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
              <div>
                <h3 className="font-semibold">Pemeriksaan pembayaran</h3>
                <p className="helper mb-4">
                  Nominal pesanan: <strong>{rupiah(current.total)}</strong>
                </p>
                {current.proofPath ? (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => current.proofPath && viewFile(current.proofPath, true)}
                    >
                      <FileText />
                      Buka Bukti Transfer
                    </Button>
                    {proofUrl && (
                      <div className="mt-5">
                        <a
                          href={proofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="section-link mb-3"
                        >
                          Buka ukuran penuh ↗
                        </a>
                        {current.proofPath.endsWith(".pdf") ? (
                          <iframe
                            title="Bukti transfer PDF"
                            src={proofUrl}
                            className="w-full h-96 border border-border"
                          />
                        ) : (
                          <img
                            src={proofUrl}
                            alt="Bukti transfer pelanggan"
                            className="max-h-96 w-full object-contain border border-border"
                          />
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="helper">Pelanggan belum mengunggah bukti transfer.</p>
                )}
                {current.paymentStatus === "BELUM_LUNAS" && current.proofPath && (
                  <>
                    <div className="alert-box">
                      Periksa nominal dan transaksi pada rekening bank sebelum menyetujui
                      pembayaran.
                    </div>
                    <label className="form-label" htmlFor="rejection">
                      Alasan penolakan
                    </label>
                    <textarea
                      id="rejection"
                      className="field"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Wajib diisi jika bukti ditolak"
                    />
                    <div className="flex flex-wrap gap-2 mt-4">
                      <Button
                        disabled={busy || !proofUrl}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Setujui pembayaran ${rupiah(current.total)}? Pastikan transaksi sesuai rekening bank.`,
                            )
                          )
                            void action("approve");
                        }}
                      >
                        <Check />
                        Setujui Pembayaran
                      </Button>
                      <Button
                        variant="outline"
                        disabled={busy || reason.trim().length < 3}
                        onClick={() => void action("reject")}
                      >
                        <X />
                        Tolak Bukti
                      </Button>
                    </div>
                  </>
                )}
                {current.rejectionReason && (
                  <p className="error-text mt-4">Alasan penolakan: {current.rejectionReason}</p>
                )}
                {current.verifiedAt && (
                  <div className="alert-box success">
                    Diverifikasi {dateLabel(current.verifiedAt)}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        <p className="helper mt-8">Menampilkan maksimal 200 pesanan terbaru.</p>
      </div>
    </section>
  );
}
