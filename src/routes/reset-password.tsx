import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { metadata } from "@/lib/store/model";

export const Route = createFileRoute("/reset-password")({
  head: () => metadata("Password Baru", "Atur password baru akun Schizo dengan bantuan admin."),
  component: ResetPassword,
});

function ResetPassword() {
  return (
    <div className="auth-layout">
      <h1 className="display">PASSWORD BARU.</h1>
      <p>
        Fitur atur ulang password mandiri belum tersedia di mode lokal. Silakan hubungi admin toko
        untuk pengaturan password akun kamu.
      </p>
      <Button asChild>
        <Link to="/auth">Kembali ke Masuk</Link>
      </Button>
    </div>
  );
}
