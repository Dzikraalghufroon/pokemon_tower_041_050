# Vector Valley · Sprint 2 (Bab 4) — Integrasi ke `pokemon_tower_041_050`

Proyek pembelajaran berbasis proyek (*Project-Based Learning*) menggunakan game RPG bergaya Game Boy Advance ($240 \times 160$ piksel) yang berjalan di peramban dengan **Rust + WebAssembly (WASM)** dan **Axum + SQLite** di sisi server.

Folder ini berisi **Sprint 2 (Bab 4: Basis dan Penyelesaian Sistem)** yang sudah diintegrasikan ke proyek Bab 3 milik mahasiswa (`linalg.rs` beserta implementasi dot, norm, normalize, `project_onto`, `slide_along_wall`, dan `trainer_can_see` tetap utuh). Peta baru **Lantai 2 · Jembatan Vektor** menggantikan peta tower, dan pemain menyeberangi sungai dengan menyelesaikan koordinat target dalam basis vektor yang dimiliki.

| Atribut | Keterangan |
| :--- | :--- |
| **Mata Kuliah** | Aljabar Linear (Praktikum) / *Linear Algebra (Practicum)* |
| **Kode / SKS / Sifat** | `25TI2103` • 1 SKS • Wajib • Semester III (Kelompok: Multimedia) |
| **Bentuk & Metode** | Tutorial, Praktik • *Problem-Based Learning, Project-Based Learning* |
| **Media** | Luring atau daring (pengembangan lokal dengan Cargo dan `rust-analyzer`) |
| **Program Studi / Jurusan** | Sarjana Terapan (D4) Teknik Informatika - Teknik Komputer & Informatika |
| **Penyusun** | Muhammad Rizqi Sholahuddin |
| **Repositori Starter (GitHub)** | **[`kyeiki/25ti2103-alin`](https://github.com/kyeiki/25ti2103-alin.git)** (branch `main`) |
| **Pengumpulan & Penilaian** | **Microsoft Teams (Assignments - LMS Kampus)** |

---

## 1. Prasyarat dan Perangkat Lunak yang Diperlukan

Pasang perangkat lunak berikut sebelum mulai. Petunjuk untuk Windows, macOS, dan Linux tersedia di [panduan instalasi](docs/PANDUAN_INSTALASI.md).

### Perangkat Lunak Wajib
1. **C/C++ Build Tools** *(untuk menautkan program Rust dan mengompilasi SQLite dengan fitur `bundled`)*:
   - **Windows:** [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (centang beban kerja **"Desktop development with C++"**).
   - **macOS:** Xcode Command Line Tools (`xcode-select --install`).
   - **Linux (Ubuntu/Debian):** `sudo apt update && sudo apt install -y build-essential pkg-config curl`.
2. **Rust & Cargo:** Unduh melalui [rustup.rs](https://rustup.rs/) (`rustup-init.exe` di Windows, atau skrip `curl` di macOS/Linux).
3. **Target WebAssembly (`wasm32-unknown-unknown`):**
   ```bash
   rustup target add wasm32-unknown-unknown
   ```
4. **`wasm-pack`:** Unduh installer dari [wasm-bindgen.github.io/wasm-pack/installer/](https://wasm-bindgen.github.io/wasm-pack/installer/), atau pasang melalui Cargo dengan perintah berikut.
   ```bash
   cargo install wasm-pack
   ```
5. **Git:** Unduh di [git-scm.com/downloads](https://git-scm.com/downloads) (pengumpulan tugas & penilaian dilakukan melalui **Microsoft Teams**, bukan GitHub Classroom).
6. **Peramban modern** (Chrome, Edge, Firefox, atau Safari) dan **koneksi internet saat kompilasi pertama** agar crate Rust dan `wasm-opt` dapat diunduh otomatis.

### Disarankan / Opsional
- **Visual Studio Code** ([code.visualstudio.com](https://code.visualstudio.com/)) + ekstensi **`rust-analyzer`**.
- **DB Browser for SQLite** ([sqlitebrowser.org/dl](https://sqlitebrowser.org/dl/)) atau ekstensi **SQLite Viewer** di VS Code untuk memeriksa `server/game.db`.
- SQLite dikompilasi bersama server melalui fitur `bundled` di `server/Cargo.toml`. Node.js tidak diperlukan.

---

## 2. Struktur Proyek

```text
pokemon_tower_041_050/
├── assets/sprites/             # Sprite RGBA yang di-embed oleh engine
├── migrations/
│   ├── 01_init.sql             # Skema SQLite awal
│   ├── 02_add_stats.sql        # Migrasi Bab 3 (distance_walked)
│   └── 02b_player_vectors.sql  # [Bab 4] Tabel player_vectors + kolom bridge_open
├── game_wasm/
│   ├── Cargo.toml
│   └── src/
│       ├── linalg.rs           # Vec2 + implementasi Bab 3 (sudah dikerjakan)
│       ├── basis.rs            # [AREA KERJA UTAMA] determinant, spans_plane, coordinates_in_basis
│       ├── tower.rs            # Konstanta peta (MAP_ID, MAP_COLUMNS, MAP_ROWS)
│       ├── vector_items.rs     # Katalog item vektor A, B, C, D
│       └── lib.rs              # Engine jembatan (peta, sprite, animasi, inventori)
├── server/
│   ├── Cargo.toml
│   └── src/main.rs             # Backend Axum + SQLite (login, save, migrasi)
├── public/
│   ├── index.html              # UI GBA + dialog jembatan vektor
│   └── vector-preview.js       # Pratinjau visual vektor a, b, dan target
└── docs/
    ├── PANDUAN_INSTALASI.md
    ├── JOBSHEET_BAB3_VECTOR_VALLEY.docx
    └── JOBSHEET_BAB4_VECTOR_VALLEY.docx
```

---

## 3. Alur Kerja & Cara Menjalankan

### Langkah 1: Lengkapi Fungsi Basis (`game_wasm/src/basis.rs`)

Ketiga fungsi bertanda `todo!()` wajib dikerjakan sesuai materi Bab 4 (determinan, uji span, dan koordinat dalam basis) sebelum uji unit lulus.

### Langkah 2: Uji dan Kompilasi ke WebAssembly

```bash
cd game_wasm
cargo test
wasm-pack build --target web --out-dir ../public/pkg
```

Ulangi perintah `wasm-pack` setiap kali `game_wasm/` berubah.

### Langkah 3: Jalankan Server dengan SQLite

```bash
cd ../server
cargo run
```

Buka `http://localhost:3000`. Gunakan akun uji:

- Nama pengguna `uji-sprint02`
- Kata sandi `Vector-Uji-02!`

Akun dibuat saat login pertama. Akun baru mulai di **Lantai 2 · Jembatan Vektor** pada `(32, 112)`.

### Langkah 4: Mainkan Level Jembatan

1. Gerakkan pemain dengan WASD atau tombol panah untuk memungut item vektor (A, B, C, D) yang tersebar di peta.
2. Mendekati **signpost** (poles/jembatan) di tepi barat sungai, dekat `(176, 112)`.
3. Pilih pasangan basis dari inventori, kirim koefisien yang benar untuk target `(4, 2)`.
4. Setelah jembatan terbuka, seberangi sungai ke sisi timur dan klik **Simpan ke SQLite**.

### Langkah 5: Bukti Persistensi

Hentikan server, jalankan kembali, lalu login dengan akun yang sama. Posisi pemain, status jembatan, dan item vektor yang sudah dipungut harus tetap tersimpan.

---

## 4. Daftar Tugas Wajib (Bab 4)

### Bagian A: Implementasi Basis (`game_wasm/src/basis.rs`)

1. `determinant(a, b)` — Hitung determinan matriks 2×2 dengan `a` dan `b` sebagai kolom:
   $$
   \det([a\ b]) = a_x b_y - a_y b_x
   $$
2. `spans_plane(a, b)` — Dua kolom membentang $\mathbb{R}^2$ jika $|\det| > 10^{-6}$.
3. `coordinates_in_basis(a, b, target)` — Selesaikan $Bc = \text{target}$ dengan aturan Cramer. Kembalikan `None` jika kolom dependen (determinan mendekati nol).

### Bagian B: Persistensi SQLite (`migrations/02b_player_vectors.sql`)

1. Tabel `player_vectors` menyimpan item vektor per pemain dengan kunci unik `(user_id, item_id)`.
2. Kolom `bridge_open` pada `player_saves` menyimpan status jembatan.
3. Perbarui `server/src/main.rs` agar data tersimpan saat tombol **Simpan ke SQLite** ditekan dan dimuat kembali saat login.
4. Jelaskan bagaimana **unique turn key / kunci unik** mencegah duplikasi saat browser mengulang pengiriman.

### Bagian C: Dokumen

- Isi [`docs/JOBSHEET_BAB4_VECTOR_VALLEY.docx`](docs/JOBSHEET_BAB4_VECTOR_VALLEY.docx) (perhitungan, kode, output tes, dan tangkapan layar).
- Unggah lewat **Microsoft Teams (Assignments)**.

---

## 5. Catatan Integrasi Bab 3 → Bab 4

| Perubahan | Keterangan |
| :--- | :--- |
| `game_wasm/src/lib.rs` | Diganti dengan engine Sprint 2 (peta sungai + jembatan, sprite, inventori). |
| `game_wasm/src/linalg.rs` | **Dipertahankan** berisi implementasi Bab 3 mahasiswa (uji unit Bab 3 tetap `ok`). |
| `public/index.html` | Diganti dengan UI dialog jembatan vektor dan katalog inventori. |
| `server/src/main.rs` | Diganti versi Bab 4: tabel `player_vectors` + `bridge_open`, tanpa `distance_walked`. |
| `migrations/01_init.sql` | Default `map_id` berubah menjadi `vector_bridge`. |
| `assets/sprites/bridge-plaque.rgba` | **Dibuat ulang** — starter Bab 4 tidak menyertakan berkas ini, sehingga paket starter tidak dapat dikompilasi. |
| Peta tower (wind zone, patroli Trainer) | Fitur Bab 3 tetap tercatat di `docs/JOBSHEET_BAB3_VECTOR_VALLEY.docx` dan dapat dipulihkan dari riwayat Git. |

---

## 6. Ketentuan Pengumpulan (Microsoft Teams)

1. **Arsip proyek kode sumber** (`.zip` berisi `game_wasm/`, `server/`, `public/`, `migrations/`, `assets/`, dan `README.md`). Kecualikan `game_wasm/target/` dan `server/target/`.
2. **Berkas `server/game.db`** hasil pengujianmu sendiri (berisi minimal satu akun dengan nama/NIM-mu dan tabel `player_vectors`).
3. **Penjelasan singkat (3-5 kalimat)** tentang cara kerja jembatan vektor dan konsep Bab 4 yang diterapkan.
4. **Berkas [`docs/JOBSHEET_BAB4_VECTOR_VALLEY.docx`](docs/JOBSHEET_BAB4_VECTOR_VALLEY.docx)** yang telah diisi lengkap.
