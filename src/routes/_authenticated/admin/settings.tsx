import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { AdminNav } from "@/components/store/dashboard-nav";
import { Button } from "@/components/ui/button";
import { catalogQuery } from "@/lib/store/queries";
import { metadata } from "@/lib/store/model";
import { adminUpdateSettings } from "@/lib/fns/admin";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  head: () =>
    metadata("Pengaturan Toko", "Kelola rekening pembayaran, kontak, workshop dan ongkir Schizo."),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  component: Settings,
});

function Settings() {
  const {
    data: { settings },
  } = useSuspenseQuery(catalogQuery);
  const [form, setForm] = useState(settings);
  const [shipping, setShipping] = useState(
    settings.shippingFee === null ? "" : String(settings.shippingFee),
  );
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const saveFn = useServerFn(adminUpdateSettings);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await saveFn({
        data: {
          name: form.name,
          whatsapp: form.whatsapp,
          address: form.address,
          hours: form.hours,
          bank: form.bank,
          bankAccount: form.bankAccount,
          bankOwner: form.bankOwner,
          shippingFee: shipping === "" ? null : Number(shipping),
        },
      });
      toast.success("Pengaturan disimpan");
      await qc.invalidateQueries({ queryKey: ["catalog"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section">
      <div className="wrap">
        <h1 className="display text-5xl">PENGATURAN TOKO.</h1>
        <AdminNav />
        <form className="max-w-2xl mt-8" onSubmit={(e) => void save(e)}>
          {(
            [
              { key: "name", label: "Nama toko" },
              { key: "whatsapp", label: "WhatsApp (format 62...)" },
              { key: "address", label: "Alamat workshop" },
              { key: "hours", label: "Jam operasional" },
              { key: "bank", label: "Nama bank" },
              { key: "bankAccount", label: "Nomor rekening" },
              { key: "bankOwner", label: "Atas nama rekening" },
            ] as const
          ).map(({ key, label }) => (
            <div className="field-group" key={key}>
              <label className="form-label" htmlFor={key}>
                {label}
              </label>
              <input
                id={key}
                className="field"
                required
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </div>
          ))}
          <div className="field-group">
            <label className="form-label" htmlFor="shipping-fee">
              Ongkir default (Rp, opsional)
            </label>
            <input
              id="shipping-fee"
              className="field"
              type="number"
              min={0}
              value={shipping}
              onChange={(e) => setShipping(e.target.value)}
            />
            <p className="helper">
              Ongkir COD ditanggung penerima dan tidak masuk total transfer. Nilai ini hanya
              referensi; nominal final diisi per pesanan saat dipacking.
            </p>
          </div>
          <Button disabled={busy}>
            <Save />
            {busy ? "Menyimpan..." : "Simpan Pengaturan"}
          </Button>
        </form>
      </div>
    </section>
  );
}
