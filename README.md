# Schizo ScreenPrinting

Aplikasi toko custom printing (kaos, apparel, merchandise). Frontend React + TanStack Start, backend lokal dengan Prisma + MySQL, session cookie yang dikelola sendiri.

## Prasyarat

- **Node.js 22+** dan npm
- **MySQL** (disarankan lewat [Laragon](https://laragon.org/) di Windows, atau MySQL lokal/Server)
- Git

## 1. Clone repository

```sh
git clone <url-repository>
cd SchizoPrintingg
```

## 2. Install dependency

```sh
npm install
```

## 3. Siapkan backend & database

1. Pastikan MySQL sudah berjalan (di Laragon: Start All).
2. Buat database kosong bernama `schizo` (mis. lewat phpMyAdmin/HeidiSQL, atau `CREATE DATABASE schizo;`).
3. Salin contoh env lalu sesuaikan kredensial MySQL:

   ```sh
   copy .env.example .env
   ```

   Isi `DATABASE_URL`, contoh:

   ```
   DATABASE_URL="mysql://root@localhost:3306/schizo"
   ```

   Jika MySQL memakai password: `mysql://root:PASSWORD@localhost:3306/schizo`.

## 4. Migrasi & seed

Generate Prisma Client, jalankan migrasi, lalu isi data awal (produk + admin):

```sh
npm run db:generate
npm run db:migrate
npm run db:seed
```

Kredensial admin hasil seed:

- Email: `iqbalcholvin03@gmail.com`
- Password: `admin12345` (ganti setelah login pertama)

## 5. Jalankan aplikasi

```sh
npm run dev
```

Buka **http://localhost:8080**. Server dan database lokal otomatis terhubung lewat `DATABASE_URL`; login sebagai admin untuk mengelola produk, pesanan, dan pengaturan toko.

## Perintah berguna

| Perintah          | Fungsi                                  |
| ----------------- | --------------------------------------- |
| `npm run dev`     | Jalankan dev server                     |
| `npm run build`   | Build produksi                          |
| `npm run test`    | Jalankan unit test                      |
| `npm run lint`    | Lint                                    |
| `npm run db:seed` | Seed ulang data awal dan admin          |
| `npm run db:studio` | Buka Prisma Studio untuk lihat data   |

## Struktur singkat

- `src/routes/` — halaman (route TanStack)
- `src/lib/fns/` — server function (harus di luar `src/server/**`)
- `src/server/` — helper server-only (`db.ts`, `auth.ts`, `products.ts`)
- `prisma/` — schema, migrasi, seed
- `public/uploads/` — file desain & bukti transfer
