# Requirements Document

## Introduction

Fitur ini menambahkan kemampuan upload foto produk langsung dari halaman admin CRUD produk (`/admin/products`). Saat ini, admin hanya bisa mengetik URL foto secara manual di field "Alamat foto produk". Dengan fitur ini, admin dapat memilih file gambar dari komputer, lalu file tersebut diunggah ke server lokal (`public/uploads/<adminId>/`) dan URL-nya otomatis diisi ke form produk. Batas ukuran file adalah 10 MB, hanya format JPG dan PNG yang diterima (PDF tidak relevan untuk foto produk).

## Glossary

- **Admin**: Pengguna dengan role `admin` yang masuk ke halaman `/admin/products`.
- **Image_Uploader**: Server function baru di `src/lib/fns/admin.ts` yang menangani penerimaan dan penyimpanan file gambar produk.
- **Product_Form**: Form create/edit produk di halaman admin `/admin/products`.
- **Upload_Zone**: Komponen UI di dalam Product_Form yang memungkinkan admin memilih file gambar.
- **Image_File**: File gambar berformat JPG atau PNG yang diunggah admin sebagai foto produk.
- **Relative_Path**: Path relatif terhadap folder `public/`, contoh: `uploads/<adminId>/<uuid>.jpg`. Path ini disimpan di database sebagai `imageUrl` produk.
- **MAX_PRODUCT_IMAGE_SIZE**: Konstanta batas ukuran Image_File, bernilai 10 MB (10.485.760 byte).

---

## Requirements

### Requirement 1: Upload Foto Produk dari Form Admin

**User Story:** Sebagai admin, saya ingin bisa memilih dan mengunggah foto produk langsung dari form tambah/edit produk, agar saya tidak perlu meng-host gambar secara terpisah dan mengetik URL secara manual.

#### Acceptance Criteria

1. WHEN admin membuka form tambah atau edit produk, THE Product_Form SHALL menampilkan Upload_Zone untuk memilih file gambar, berdampingan dengan field teks "Alamat foto produk" yang sudah ada.
2. WHEN admin memilih file melalui Upload_Zone, THE Product_Form SHALL menampilkan pratinjau thumbnail gambar yang dipilih.
3. WHEN admin mengklik tombol upload atau menyimpan produk dengan file terpilih, THE Image_Uploader SHALL menerima file tersebut, menyimpannya ke `public/uploads/<adminId>/`, dan mengembalikan Relative_Path.
4. WHEN Image_Uploader berhasil menyimpan file, THE Product_Form SHALL mengisi field `imageUrl` dengan Relative_Path hasil upload secara otomatis, menggantikan nilai sebelumnya.
5a. IF Image_Uploader gagal menerima atau menyimpan file, THEN THE Product_Form SHALL menampilkan pesan error dan membatalkan penyimpanan produk.
5. THE Product_Form SHALL tetap memperbolehkan admin mengetik URL secara manual di field `imageUrl` apabila tidak menggunakan Upload_Zone.

### Requirement 2: Validasi File di Sisi Client dan Server

**User Story:** Sebagai admin, saya ingin mendapat pesan kesalahan yang jelas jika file yang saya pilih tidak memenuhi syarat, agar saya tahu apa yang perlu diperbaiki.

#### Acceptance Criteria

1. WHEN admin memilih file dengan ukuran melebihi MAX_PRODUCT_IMAGE_SIZE (10 MB), THE Upload_Zone SHALL menampilkan pesan kesalahan "Ukuran foto melebihi 10 MB" dan menolak file tersebut tanpa mengunggahnya.
2. WHEN admin memilih file dengan tipe bukan `image/jpeg` atau `image/png`, THE Upload_Zone SHALL menampilkan pesan kesalahan "Hanya JPG dan PNG yang diizinkan" dan menolak file tersebut.
3. WHEN Image_Uploader menerima request, THE Image_Uploader SHALL memverifikasi bahwa ukuran file tidak melebihi MAX_PRODUCT_IMAGE_SIZE dan tipe MIME adalah `image/jpeg` atau `image/png`.
4. IF Image_Uploader menerima file yang tidak memenuhi kriteria validasi, THEN THE Image_Uploader SHALL mengembalikan error dengan pesan deskriptif dan tidak menyimpan file ke disk.
5. WHEN Image_Uploader memverifikasi file, THE Image_Uploader SHALL memeriksa magic bytes file (FFD8FF untuk JPG, 89504E47 untuk PNG) agar tipe MIME yang diklaim client sesuai isi file yang sebenarnya.

### Requirement 3: Otorisasi Server-Side

**User Story:** Sebagai pengelola sistem, saya ingin memastikan hanya admin yang dapat mengunggah foto produk, agar endpoint upload tidak dapat disalahgunakan oleh pengguna biasa.

#### Acceptance Criteria

1. WHEN Image_Uploader dipanggil, THE Image_Uploader SHALL memanggil `requireAdmin()` sebelum memproses file apapun.
2. IF caller bukan admin, THEN THE Image_Uploader SHALL mengembalikan error "Akses ditolak" dan tidak menyimpan file ke disk.
3. THE Image_Uploader SHALL menyimpan file ke subdirektori `public/uploads/<adminId>/` di mana `<adminId>` adalah ID admin yang terautentikasi dari sesi, bukan dari input client.

### Requirement 4: Penyimpanan File Lokal

**User Story:** Sebagai pengelola sistem, saya ingin foto produk disimpan di server lokal dalam struktur direktori yang konsisten, agar file mudah diakses dan dikelola.

#### Acceptance Criteria

1. WHEN Image_Uploader menyimpan file, THE Image_Uploader SHALL membuat direktori `public/uploads/<adminId>/` jika belum ada.
2. THE Image_Uploader SHALL menamai file menggunakan UUID acak dan ekstensi yang sesuai tipe file (`.jpg` atau `.png`), sehingga nama file bersifat unik dan tidak dapat ditebak.
3. WHEN Image_Uploader berhasil menyimpan file, THE Image_Uploader SHALL mengembalikan Relative_Path dalam format `uploads/<adminId>/<uuid>.<ext>`.
4. THE Product_Form SHALL menyimpan Relative_Path tersebut sebagai nilai `imageUrl` produk ke database melalui `adminSaveProduct`, sehingga gambar dapat diakses di URL `/<relative_path>`.
5. IF `adminSaveProduct` gagal menyimpan `imageUrl` ke database, THEN THE Product_Form SHALL menolak seluruh operasi simpan produk sehingga data produk dan referensi gambar tetap konsisten.

### Requirement 5: Pengalaman Admin saat Upload Gagal atau Lambat

**User Story:** Sebagai admin, saya ingin mendapat umpan balik yang jelas saat proses upload berlangsung atau ketika upload gagal, agar saya tidak bingung apakah aksi saya berhasil.

#### Acceptance Criteria

1. WHEN admin memulai proses upload, THE Product_Form SHALL menampilkan indikator loading dan menonaktifkan tombol simpan hingga upload selesai.
2. IF Image_Uploader mengembalikan error, THEN THE Product_Form SHALL menampilkan toast notifikasi dengan pesan error yang diterima dari server dan tidak mengubah nilai `imageUrl` yang ada.
3. WHEN admin memilih file baru melalui Upload_Zone setelah upload sebelumnya berhasil, THE Product_Form SHALL mereset pratinjau dan mengizinkan upload ulang.
