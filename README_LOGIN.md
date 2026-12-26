# Panduan Login & Menjalankan Program (`README_LOGIN.md`)

Dokumen ini menjelaskan alur autentikasi (login/registrasi), cara menjalankan aplikasi **Mecha Salvager (`pokemon_tower_041_050`)**, serta akun dan konfigurasi uji coba.

---

## 1. Akun & Konfigurasi Uji Coba

### Akun Uji Coba
Gunakan kredensial berikut pada halaman login utama:

| Field | Nilai |
| :--- | :--- |
| **Username / Nama Pilot** | `Mecha-01` |
| **Password** | `1` |

> **Catatan:** Akun `Mecha-01` sudah terdaftar di dalam basis data `server/game.db` (termasuk riwayat skor di tabel `mecha_runs`). Sistem juga mendukung **registrasi otomatis**: jika memasukkan *username* baru yang belum terdaftar, akun akan otomatis dibuat pada login pertama.

### Konfigurasi Default
| Parameter | Nilai Default | Keterangan |
| :--- | :--- | :--- |
| **Port Server** | `43104` | Dapat diubah lewat environment variable `VECTOR_VALLEY_PORT`. |
| **Alamat Akses** | `http://localhost:43104` | URL utama aplikasi setelah server dijalankan. |
| **File Basis Data** | `server/game.db` | SQLite dengan migrasi otomatis saat server mulai. |
| **Folder Statis** | `public/` | Disajikan langsung oleh Axum melalui `ServeDir`. |
| **Cookie Sesi** | `vector_valley_session_sprint03_student` | Disimpan di browser dengan flag `HttpOnly; SameSite=Strict`. |
| **Masa Berlaku Sesi** | `8 jam` | Disimpan di memori server (`SESSION_TTL`). |

---

## 2. Cara Menjalankan Program

### Prasyarat
- **Rust & Cargo** sudah terpasang.
- **Target `wasm32-unknown-unknown`** dan **`wasm-pack`** (diperlukan hanya jika ingin membangun ulang modul WebAssembly di `game_wasm/`).

### Langkah 1 (Opsional): Kompilasi WebAssembly
Folder `public/pkg/` sudah berisi hasil build WASM. Jalankan ulang perintah ini **hanya jika ada perubahan** pada kode Rust di dalam `game_wasm/`:

```bash
cd game_wasm
wasm-pack build --target web --out-dir ../public/pkg
cd ..
```

### Langkah 2: Jalankan Server Backend (Axum + SQLite)
Dari folder utama proyek:

```bash
cd server
cargo run
```

Saat berhasil berjalan, terminal akan menampilkan:
```text
Database SQLite: .../server/game.db
Folder statis: .../public
Server berjalan di http://localhost:43104
```

Jika ingin menggunakan port lain (misalnya `3000`):
```bash
VECTOR_VALLEY_PORT=3000 cargo run
```

### Langkah 3: Buka di Peramban
1. Buka `http://localhost:43104` di peramban.
2. Masukkan **Username / Nama Pilot**: `Mecha-01` dan **Password**: `1`.
3. Klik tombol **Login & Mulai Misi**.

Halaman tambahan yang tersedia di server yang sama:
- `/` (`index.html`) — Halaman login & misi utama *Mecha Salvager*
- `/lab.html` — Laboratorium Matriks
- `/tower.html` — Menara Vektor

---

## 3. Penjelasan Alur Login

Alur autentikasi diimplementasikan pada frontend ([`public/index.html`](public/index.html), [`public/game.js`](public/game.js)) dan backend ([`server/src/main.rs`](server/src/main.rs)).

```text
Browser (index.html + game.js)
   │
   │ 1. POST /api/login { "username": "Mecha-01", "password": "1" }
   ▼
Backend Axum (server/src/main.rs)
   │
   │ 2. Validasi input kosong (400 jika kosong)
   │ 3. Pembatasan konkurensi Semaphore (maks. 2 proses auth paralel)
   │ 4. Cek username di tabel SQLite `users`
   │    ├─ Belum ada -> Hash password dengan Argon2 + salt acak (OsRng),
   │    │               INSERT ke tabel `users` (registrasi otomatis)
   │    └─ Sudah ada -> Verifikasi password terhadap `password_hash`
   │                    (401 jika password salah)
   │ 5. Pastikan baris `player_saves` tersedia untuk `user_id`
   │ 6. Buat token sesi acak 32 byte (Base64), simpan di memori server (TTL 8 jam)
   │
   ▼ 7. Set-Cookie: vector_valley_session_sprint03_student=<token>; HttpOnly; SameSite=Strict
        Response 200 OK { "state": { "weather": ..., "catches": [...] } }
Browser
   │
   └─ 8. Masuk ke permainan (`startNewMission()`).
```

### Rincian Tahapan
1. **Input & Validasi Sisi Klien** (`loginAndStart()` di `public/game.js`):
   - Nilai *username* (`#pilot-name`, default terisi `Mecha-01`) dan *password* (`#pilot-password`) dibaca lalu diperiksa tidak kosong.
   - Frontend mengirim permintaan `POST /api/login` dengan payload JSON `{ username, password }`.
2. **Validasi & Pembatasan Beban Server** (`login_or_register()` di `server/src/main.rs`):
   - Jika `username` (setelah di-trim) atau `password` kosong, server mengembalikan `400 Bad Request`.
   - Proses *hashing* dijalankan di thread blocking dengan batas `auth_slots = Semaphore::new(2)`. Jika penuh, server mengembalikan `503 Service Unavailable`.
3. **Registrasi Otomatis & Verifikasi Argon2** (`authenticate()` di `server/src/main.rs`):
   - Server mencari `username` di tabel `users`.
   - Jika belum terdaftar, password di-hash menggunakan **Argon2** dengan salt acak (`OsRng`) dan disimpan ke tabel `users`.
   - Jika sudah terdaftar, password diverifikasi dengan `Argon2::verify_password`. Jika tidak cocok, server mengembalikan `401 Unauthorized` dengan pesan `"Kata sandi untuk akun ini salah."`.
4. **Inisialisasi Data & Pembuatan Sesi**:
   - Server memastikan baris pengguna ada di tabel `player_saves`.
   - Server membuat token sesi acak 32 byte (Base64), menyimpannya di `sessions` (`HashMap`) dengan masa berlaku **8 jam**, dan menghapus sesi lama jika browser sebelumnya sudah memiliki cookie sesi.
   - Cookie dikirim lewat header `Set-Cookie` dengan atribut `Path=/; HttpOnly; SameSite=Strict; Max-Age=28800` dan `Cache-Control: no-store`.
5. **Penggunaan Sesi pada Endpoint Terproteksi**:
   - Cookie sesi otomatis dikirim browser untuk endpoint `/api/progress`, `/api/battle-logs`, `/api/lab`, dan `/api/tower`.
   - Jika sesi tidak valid atau kedaluwarsa, endpoint tersebut mengembalikan `401 Unauthorized` (`"Sesi berakhir. Silakan login kembali."`).
   - Karena sesi disimpan di memori server, pengguna perlu **login ulang** setelah server di-restart.
6. **Mode Offline / Fallback Statis**:
   - Apabila endpoint `/api/login` tidak dapat dijangkau (misalnya halaman dibuka lewat server statis tanpa backend Rust), `public/game.js` akan tetap menjalankan permainan dengan penyimpanan papan skor lokal di `localStorage` browser (`mecha_salvager_runs_v1`).

---

## 4. Ringkasan Endpoint Autentikasi & Data

| Method | Endpoint | Autentikasi | Fungsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/login` | Publik | Login atau registrasi otomatis & membuat cookie sesi |
| `POST` | `/api/progress` | Cookie sesi | Menyimpan progres & log giliran ke SQLite |
| `GET` | `/api/battle-logs` | Cookie sesi | Mengambil riwayat log pertarungan pengguna |
| `GET` / `POST` | `/api/lab` | Cookie sesi | Status & pengiriman percobaan Laboratorium Matriks |
| `GET` / `POST` | `/api/tower` | Cookie sesi | Status & pengiriman percobaan Menara Vektor |
| `POST` | `/api/mecha/save` | Publik | Menyimpan hasil misi *Mecha Salvager* ke `mecha_runs` |
| `GET` | `/api/mecha/leaderboard` | Publik | Menampilkan 10 skor teratas dari `mecha_runs` |
