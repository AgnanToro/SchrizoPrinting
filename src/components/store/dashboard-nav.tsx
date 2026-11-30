import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logout } from "@/lib/fns/auth.functions";

function useLogout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  return async () => {
    await logout();
    qc.clear();
    await navigate({ to: "/auth" });
  };
}

export function CustomerNav() {
  const onLogout = useLogout();
  return (
    <nav className="dashboard-nav">
      <Link to="/dashboard" activeProps={{ className: "active" }}>
        Riwayat Pesanan
      </Link>
      <Link to="/profile" activeProps={{ className: "active" }}>
        Profil Saya
      </Link>
      <Button variant="ghost" onClick={() => void onLogout()}>
        <LogOut />
        Keluar
      </Button>
    </nav>
  );
}

export function AdminNav() {
  const onLogout = useLogout();
  return (
    <nav className="dashboard-nav">
      <Link to="/admin" activeOptions={{ exact: true }} activeProps={{ className: "active" }}>
        Dashboard
      </Link>
      <Link to="/admin/products" activeProps={{ className: "active" }}>
        Produk
      </Link>
      <Link to="/admin/orders" activeProps={{ className: "active" }}>
        Pesanan
      </Link>
      <Link to="/admin/payments" activeProps={{ className: "active" }}>
        Verifikasi Pembayaran
      </Link>
      <Link to="/admin/pickup" activeProps={{ className: "active" }}>
        Pengambilan
      </Link>
      <Link to="/admin/customers" activeProps={{ className: "active" }}>
        Pelanggan
      </Link>
      <Link to="/admin/settings" activeProps={{ className: "active" }}>
        Pengaturan
      </Link>
      <Button variant="ghost" onClick={() => void onLogout()}>
        <LogOut />
        Keluar
      </Button>
    </nav>
  );
}
