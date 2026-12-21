# KonveksiPro — Sistem ERP Konveksi, Printing & Garment

![Laravel](https://img.shields.io/badge/Laravel-13.x-FF2D20?logo=laravel&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.3%2B-777BB4?logo=php&logoColor=white)
![React](https://img.shields.io/badge/React-19.x-61DAFB?logo=react&logoColor=black)
![Inertia.js](https://img.shields.io/badge/Inertia.js-3.x-9553E9)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-06B6D4?logo=tailwindcss&logoColor=white)
![MariaDB](https://img.shields.io/badge/MariaDB%20%2F%20MySQL-Compatible-003545?logo=mariadb&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

**KonveksiPro** adalah aplikasi web ERP manajemen usaha konveksi, printing (sublim/DTF/sablon), dan garment berbasis **Laravel + React (Inertia.js + Tailwind CSS)** dengan database **MySQL / MariaDB**.

Seluruh proses operasional saling terhubung dalam satu sistem — mulai dari pencatatan pesanan & mockup, DP/pembayaran, pipeline produksi 7 tahap (Printing → Press → Cutting → Sewing → Finishing → QC → Rework), stok & mutasi gudang, packing list, delivery order & surat jalan, hingga laporan keuangan (AR, HPP, arus kas, dan Profit & Loss).

---

## Daftar Isi

- [Fitur & 12 Modul Utama](#fitur--12-modul-utama)
- [Alur Integrasi Otomatis](#alur-integrasi-otomatis)
- [Tech Stack](#tech-stack)
- [Prasyarat](#prasyarat)
- [Instalasi & Menjalankan dari Awal](#instalasi--menjalankan-dari-awal)
- [Konfigurasi Environment (.env)](#konfigurasi-environment-env)
- [Akun Default & Role Bawaan (RBAC)](#akun-default--role-bawaan-rbac)
- [Struktur Database & Direktori](#struktur-database--direktori)
- [Pengujian (Testing)](#pengujian-testing)
- [Catatan Keamanan](#catatan-keamanan)
- [Lisensi](#lisensi)

---

## Fitur & 12 Modul Utama

| No | Modul | Sub-menu & Fitur |
| :-: | :--- | :--- |
| 1 | **Dasbor** | KPI operasional & keuangan real-time (pesanan aktif, omzet, laba bersih, piutang/AR, WIP produksi, nilai stok material), grafik tren keuangan 6 bulan & pipeline produksi (Recharts), pesanan terbaru, deadline terdekat, alert stok menipis, serta panduan awal saat database masih kosong. |
| 2 | **Master Data** | **Pelanggan** (retail, reseller, grosir, corporate), **Produk** (dengan upload foto & estimasi HPP), **Material** (kain, tinta, kertas sublim, benang, aksesoris, packaging), **Jasa Printing**, **Size** (muat template cepat XS–4XL & surcharge), **Supplier**, **Karyawan**, serta **User & Role** (matriks izin View/Manage per modul). |
| 3 | **Sales** | **Pesanan** (breakdown qty otomatis per size, diskon, PPN, ongkir, cetak invoice A4, kirim langsung ke produksi/SPK), **Mockup/Lampiran** (upload gambar/PDF/SVG, versi, status menunggu/revisi/ACC), **Payment/DP** (DP, termin, pelunasan, refund + upload bukti transfer), dan **Pelanggan**. |
| 4 | **Produksi** | **Order Aktif** (tampilan Kanban & Tabel, cetak SPK A4), serta 7 halaman tahap kerja terpisah: **Printing**, **Press**, **Cutting**, **Sewing**, **Finishing**, **QC**, dan **Rework** lengkap dengan log aktivitas, pencatatan qty OK/reject, dan alasan cacat. |
| 5 | **Gudang** | **Stok Material** (stok masuk/pembelian dengan average cost & opsi catat kas keluar, serta stock opname), **Pemakaian Material** (pengeluaran bahan terhubung ke SPK), **Finished Goods** (barang jadi hasil QC & pengeluaran manual), dan **Mutasi Stok** (buku besar keluar-masuk + export CSV). |
| 6 | **Packing** | **Packing List** (tarik item otomatis dari Sales Order, rincian koli/dus, berat total, dimensi paket, status packing/siap kirim/dikirim, dan cetak Packing List A4). |
| 7 | **Pengiriman** | **Delivery Order** (otomatis menerbitkan nomor Surat Jalan), **Surat Jalan** (dokumen A4 siap cetak dengan kolom tanda tangan pengirim, kurir, penerima), dan **Delivery Tracking** (timeline checkpoint pengiriman hingga diterima). |
| 8 | **Keuangan** | **Income** (pemasukan usaha), **Account Receivable** (piutang & analisa umur piutang/aging: belum jatuh tempo, 1–30, 31–60, >60 hari), **Biaya Produksi / HPP** (material, printing, tenaga kerja, overhead, shipping + analisa margin per order), **Payment** (arus kas masuk/keluar), dan **Profit & Loss** (laporan laba rugi + grafik 6 bulan). |
| 9 | **Laporan** | Rekap terpadu **Penjualan**, **Produksi**, **Gudang & Mutasi**, **Pengiriman**, dan **Keuangan** dengan filter rentang tanggal, tampilan cetak A4, dan **export CSV (UTF-8 BOM)** yang kompatibel langsung dengan Microsoft Excel. |
| 10 | **Kalender** | Menggabungkan otomatis **deadline Sales Order**, **deadline SPK Produksi**, **jadwal pengiriman DO**, serta **agenda manual** per tanggal dengan label warna. |
| 11 | **Pengaturan** | Profil usaha & logo, rekening bank (ditampilkan di invoice), tarif PPN & lead time default, **prefix penomoran dokumen otomatis** (`SO`, `SPK`, `PAY`, `PL`, `DO`, `SJ`, `MUT`, `USE`, `TRX`, `HPP`), catatan kaki invoice/surat jalan, serta edit profil & ganti password akun aktif. |
| 12 | **Keluar** | Logout aman yang menghapus sesi autentikasi dan me-regenerate CSRF token. |

---

## Alur Integrasi Otomatis

```mermaid
flowchart LR
    SO["Sales Order"] -->|"Catat Payment / DP"| PAY["Pembayaran Sales"]
    PAY -->|"Auto-sync terverifikasi"| INC["Keuangan: Income & Arus Kas"]
    SO -->|"Kirim ke Produksi"| SPK["SPK Produksi"]
    SPK --> STAGE["Printing -> Press -> Cutting -> Sewing -> Finishing -> QC"]
    STAGE <-->|"Cacat / Perbaikan"| RW["Rework"]
    STAGE -->|"Lulus QC"| FG["Gudang: Finished Goods"]
    MAT["Gudang: Stok Material"] -->|"Pemakaian Material"| HPP["Keuangan: Biaya Produksi / HPP"]
    MAT -->|"Pembelian Stok Masuk"| CASH["Keuangan: Kas Keluar"]
    HPP --> PL["Profit & Loss"]
    INC --> PL
    FG --> PLST["Packing List"]
    PLST --> DO["Delivery Order & Surat Jalan"]
    DO --> TRK["Delivery Tracking"]
```

- **Pembayaran Sales → Keuangan:** Setiap pembayaran (`dp`, `termin`, `pelunasan`, `refund`) berstatus `verified` otomatis memperbarui `paid_amount`, `payment_status` pesanan, dan membuat transaksi di `finance_transactions`.
- **Pemakaian Material → Stok & HPP:** Mencatat pemakaian bahan otomatis mengurangi stok material, mencatat log mutasi stok (`out`), dan memasukkan biaya ke `production_costs` (HPP). Membatalkan pemakaian otomatis mengembalikan stok dan menghapus entri HPP terkait.
- **Lulus QC → Barang Jadi:** Menyelesaikan tahap `QC` dengan outcome selesai otomatis memasukkan qty lulus ke `finished_goods` beserta mutasi stok (`in`), lalu mengubah status Sales Order menjadi `qc_passed`.
- **Delivery Order → Tracking & Order:** Menerbitkan DO otomatis membuat nomor Surat Jalan, mencatat event tracking awal, serta memperbarui status pesanan saat dikirim (`shipped`) maupun diterima (`completed`).
- **Pembelian Material vs HPP:** Pembelian stok material dicatat sebagai arus kas keluar (`material_purchase`) dan tidak dihitung ganda pada laporan Laba Rugi — hanya material yang benar-benar terpakai produksi yang masuk ke bagian HPP.

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Backend** | PHP `8.3+` (teruji di `8.4.28`), Laravel `13.x`, Inertia Laravel `3.x` |
| **Frontend** | React `19.x`, `@inertiajs/react` `3.x`, Tailwind CSS `4.x`, Vite `8.x` |
| **Ikon & Visualisasi** | `lucide-react`, `recharts` |
| **Database** | MariaDB `13.1` / MySQL (kompatibel juga dengan SQLite untuk pengujian) |
| **Testing** | PHPUnit `12.x` |

---

## Prasyarat

- **PHP `>= 8.3`** dengan ekstensi: `bcmath`, `curl`, `exif`, `fileinfo`, `gd`, `intl`, `mbstring`, `mysqli`, `openssl`, `pdo_mysql`, `sodium`, `zip` (serta `pdo_sqlite` & `sqlite3` untuk menjalankan test in-memory)
- **Composer `>= 2.x`**
- **Node.js `>= 20.x`** & **npm**
- **MySQL / MariaDB** (bisa via server standalone, Laragon, XAMPP, atau Docker)

---

## Instalasi & Menjalankan dari Awal

### Opsi A — Cara Cepat di Windows (`start-konveksi.bat`)

Untuk environment Windows yang telah disiapkan di workspace ini, cukup double-click atau jalankan:

```powershell
.\start-konveksi.bat
```

Script otomatis menyalakan MariaDB, menjalankan Laravel di `http://127.0.0.1:8000`, dan membuka browser.

> Sesuaikan path `MARIADBD`, `MARIADB_INI`, dan `PHP` di dalam `start-konveksi.bat` apabila lokasi instalasi berbeda di komputer lain.

### Opsi B — Setup Manual (Langkah Lengkap)

```bash
# 1. Clone repository & masuk ke folder project
git clone <url-repository-anda> konveksi
cd konveksi

# 2. Install dependency PHP & JavaScript
composer install
npm install

# 3. Salin file environment & generate application key
cp .env.example .env          # Windows PowerShell: copy .env.example .env
php artisan key:generate
```

4. **Buat database MySQL/MariaDB** bernama `konveksi`:

```sql
CREATE DATABASE IF NOT EXISTS konveksi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

5. **Sesuaikan koneksi database di `.env`** (lihat bagian [Konfigurasi Environment](#konfigurasi-environment-env)), lalu jalankan:

```bash
# 6. Jalankan migrasi & seeder (hanya role, settings, dan 1 akun admin default)
php artisan migrate --seed

# 7. Buat symlink storage agar foto produk, mockup, logo & bukti bayar bisa diakses
php artisan storage:link

# 8. Build aset frontend
npm run build

# 9. Jalankan server Laravel
php artisan serve --host=127.0.0.1 --port=8000
```

Buka **`http://127.0.0.1:8000`** di browser.

> Saat development aktif mengubah komponen React/Tailwind, jalankan `npm run dev` di terminal terpisah.

### Reset Ulang Database (Bersih)

> **Peringatan:** perintah ini menghapus seluruh data yang ada di database.

```bash
php artisan migrate:fresh --seed
```

---

## Konfigurasi Environment (`.env`)

Sesuaikan bagian berikut pada file `.env`:

```env
APP_NAME=KonveksiPro
APP_URL=http://127.0.0.1:8000
APP_LOCALE=id
APP_FALLBACK_LOCALE=id
APP_FAKER_LOCALE=id_ID
APP_TIMEZONE=Asia/Jakarta

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=konveksi
DB_USERNAME=root
DB_PASSWORD=
```

*(Catatan: `APP_TIMEZONE` dibaca oleh `config/app.php` dengan default `Asia/Jakarta`.)*

---

## Akun Default & Role Bawaan (RBAC)

Database awal sengaja dibiarkan **kosong dari data transaksi/master bisnis** dan hanya mengisi data sistem esensial:

- **Akun Super Admin Default**
  - Email: `admin@konveksi.local`
  - Password: `password`
- **5 Role Bawaan** (`database/seeders/DatabaseSeeder.php`)
  1. `Super Admin` (`super-admin`) — akses penuh ke seluruh modul & pengaturan.
  2. `Admin Sales` (`sales`) — kelola sales & kalender; lihat dasbor, master, produksi, gudang, packing, pengiriman, laporan.
  3. `Operator Produksi` (`produksi`) — kelola produksi; lihat dasbor, gudang, packing, laporan, kalender.
  4. `Staff Gudang & Pengiriman` (`gudang`) — kelola gudang, packing & pengiriman; lihat dasbor, master, produksi, laporan, kalender.
  5. `Keuangan` (`keuangan`) — kelola keuangan & laporan; lihat dasbor, master, sales, produksi, gudang, pengiriman, kalender.

Role baru dan kombinasi izin `view` / `manage` per modul dapat ditambah dan diubah kapan saja melalui menu **Master Data → User & Role**.

---

## Struktur Database & Direktori

### Migrasi Database (`database/migrations/`)
1. `2026_12_20_000001_create_roles_and_settings_tables.php` — `roles`, `settings`
2. `2026_12_20_000002_create_master_data_tables.php` — `customers`, `suppliers`, `sizes`, `products`, `materials`, `printing_services`, `employees`, serta kolom tambahan `users`
3. `2026_12_20_000003_create_sales_tables.php` — `sales_orders`, `sales_order_items`, `order_mockups`, `sales_payments`
4. `2026_12_20_000004_create_production_tables.php` — `production_orders`, `production_stage_logs`
5. `2026_12_20_000005_create_warehouse_tables.php` — `material_usages`, `finished_goods`, `stock_mutations`
6. `2026_12_20_000006_create_packing_and_shipping_tables.php` — `packing_lists`, `packing_list_items`, `delivery_orders`, `delivery_tracking_events`
7. `2026_12_20_000007_create_finance_and_calendar_tables.php` — `finance_transactions`, `production_costs`, `calendar_events`

### Struktur Utama Project
```text
app/
├── Http/
│   ├── Controllers/
│   │   ├── Master/
│   │   │   ├── CustomerController.php
│   │   │   ├── EmployeeController.php
│   │   │   ├── MaterialController.php
│   │   │   ├── PrintingServiceController.php
│   │   │   ├── ProductController.php
│   │   │   ├── SizeController.php
│   │   │   ├── SupplierController.php
│   │   │   └── UserRoleController.php
│   │   ├── AuthController.php
│   │   ├── CalendarController.php
│   │   ├── DashboardController.php
│   │   ├── FinanceController.php
│   │   ├── PackingController.php
│   │   ├── ProductionController.php
│   │   ├── ReportController.php
│   │   ├── SalesController.php
│   │   ├── SettingController.php
│   │   ├── ShippingController.php
│   │   └── WarehouseController.php
│   └── Middleware/
│       ├── CheckModuleAccess.php     # Proteksi izin modul per role
│       └── HandleInertiaRequests.php # Shared auth, settings, badges & flash
├── Models/                           # Eloquent models seluruh domain konveksi
└── Support/
    └── DocumentNumber.php            # Generator nomor dokumen otomatis (SO, SPK, DO, SJ, dll.)
database/
├── migrations/
└── seeders/DatabaseSeeder.php        # Seeder role, settings default & akun admin
resources/
├── css/app.css                       # Konfigurasi Tailwind CSS v4 & print styles A4
├── views/app.blade.php               # Root template Inertia
└── js/
    ├── Components/UI.jsx             # Komponen UI reusable (Modal, StatCard, Table, Pagination, dll.)
    ├── Layouts/AppLayout.jsx         # Sidebar 12 modul, header, badge alert & toast
    ├── lib/format.js                 # Formatter Rupiah, tanggal, RBAC helper & status badge
    └── Pages/                        # 37 halaman React Inertia untuk seluruh modul & print view
routes/web.php                        # 113 route aplikasi terproteksi middleware auth & module
tests/Feature/KonveksiErpTest.php     # Feature test auth, 12 modul, alur end-to-end & RBAC
start-konveksi.bat                    # Launcher cepat Windows (MariaDB + Laravel)
```

---

## Pengujian (Testing)

PHPUnit dikonfigurasi menggunakan SQLite in-memory (`phpunit.xml`), sehingga tidak mengubah isi database MariaDB lokal Anda:

```bash
php artisan test --filter=KonveksiErpTest
```

Cakupan test (`4 test`, `77 assertions`):
- Redirect tamu ke `/login`
- Login admin & akses seluruh halaman dari 12 modul (`HTTP 200`)
- Alur end-to-end lintas modul: Customer → Material → Stok Masuk → Sales Order → DP Payment (sync Keuangan) → SPK Produksi → Pemakaian Material (potong stok & HPP) → Lulus QC (Finished Goods) → Export CSV → Logout
- Pembatasan hak akses RBAC untuk role `Operator Produksi`

---

## Catatan Keamanan

- **Segera ganti password default** `admin@konveksi.local` melalui menu **Pengaturan → Akun & Password** sebelum digunakan di lingkungan produksi.
- Jangan commit file `.env` atau kredensial database/server ke repository GitHub.
- Untuk deployment produksi, set `APP_ENV=production`, `APP_DEBUG=false`, gunakan password database yang kuat, dan jalankan `npm run build` serta `php artisan optimize`.

---

## Lisensi

Project ini menggunakan lisensi **MIT**.
