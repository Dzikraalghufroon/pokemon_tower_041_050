# MECHA SALVAGER

> **A 2D Top-Down Sci-Fi Action Adventure Game Powered by Rust and WebAssembly.**

Mecha Salvager adalah game 2D dengan perspektif *Top-Down* yang mengambil tema eksplorasi stasiun luar angkasa. Pemain mengendalikan robot penyelamat yang harus melewati berbagai rintangan, mengumpulkan komponen teknologi, meretas komputer utama, dan mengalahkan monster yang menguasai stasiun luar angkasa.

Game ini dikembangkan menggunakan **Rust** sebagai bahasa pemrograman utama dengan target kompilasi **WebAssembly (WASM)** agar dapat dimainkan langsung melalui browser.

Proyek ini juga mengintegrasikan konsep matematika dari materi perkuliahan, yaitu Vektor, Basis dan Span, serta Rantai Markov ke dalam mekanik permainan.

---

## 1. Project Overview

### 1.1 Game Information

| Informasi | Deskripsi |
|---|---|
| Nama Game | Mecha Salvager |
| Genre | Sci-Fi, Adventure, Action |
| Perspective | 2D Top-Down |
| Programming Language | Rust |
| Game Platform | Web Browser |
| Compilation Target | WebAssembly |
| Backend | Rust |
| Database | SQLite |
| Combat System | Melee Only |

### 1.2 Storyline

Pemain berperan sebagai robot penyelamat yang terbangun di sebuah stasiun luar angkasa terbengkalai. Stasiun tersebut telah dikuasai oleh monster misterius.

Untuk mencapai monster dan menyelesaikan misi, pemain harus melewati lorong berbahaya yang dilengkapi drone patroli, laser keamanan, genangan oli, dan bagian kapal yang berlubang.

Setelah berhasil melewati lorong, pemain harus mencari komponen teknologi yang tersebar di dalam ruangan dan menggunakannya untuk memecahkan kode komputer utama.

Jika berhasil, gerbang menuju arena monster akan terbuka. Pemain harus mengalahkan monster menggunakan sistem pertarungan jarak dekat.

### 1.3 Core Gameplay

1. Memulai permainan dari Starting Base.
2. Menjelajahi lorong stasiun luar angkasa.
3. Menghindari laser dan drone patroli.
4. Melewati genangan oli dan lubang luar angkasa.
5. Mengumpulkan cipher vector.
6. Menyelesaikan puzzle Basis dan Span.
7. Membuka gerbang menuju Boss Arena.
8. Mengalahkan monster utama.
9. Menyelesaikan misi.

---

## 2. Technology Stack

Teknologi yang digunakan dalam pengembangan game:

| Teknologi | Fungsi |
|---|---|
| Rust | Bahasa pemrograman utama |
| WebAssembly | Menjalankan game di browser |
| wasm-bindgen | Penghubung Rust dengan JavaScript |
| wasm-pack | Build dan packaging WebAssembly |
| HTML5 Canvas | Rendering visual game |
| JavaScript | Integrasi browser dan Canvas |
| CSS | Styling antarmuka |
| Cargo | Dependency dan build management |
| SQLite | Penyimpanan data permainan |
| Git | Version control |

### 2.1 Arsitektur Sistem

```text
                 WEB BROWSER
                      |
             HTML / CSS / JavaScript
                      |
                 HTML5 Canvas
                      |
                WebAssembly
                      |
              Rust Game Engine
                      |
        +-------------+-------------+
        |             |             |
     Movement       Physics       Gameplay
        |             |             |
      Vector       Collision      Combat
        |             |             |
        +-------------+-------------+
                      |
                 Rust Server
                      |
                   SQLite
```

**Catatan arsitektur:**

- `game_wasm/` menangani logika permainan yang dikompilasi menjadi WebAssembly.
- `public/` berisi halaman web, JavaScript, sprite, dan hasil build WebAssembly.
- `server/` menangani backend dan penyimpanan data.
- `migrations/` menyimpan perubahan struktur database.
- `assets/` menyimpan aset asli pengembangan.

Game utama harus tetap dapat berjalan tanpa koneksi backend. Server digunakan untuk fitur tambahan seperti penyimpanan progres, leaderboard, atau data pemain apabila fitur tersebut diimplementasikan.

---

## 3. Project Directory Structure

Struktur direktori proyek:

```text
Mecha-Salvager/
│
├── assets/
│   └── sprites/
│
├── docs/
│
├── game_wasm/
│   ├── src/
│   │
│   ├── target/
│   │   ├── debug/
│   │   ├── flycheck0/
│   │   ├── release/
│   │   ├── wasm32-unknown-unknown/
│   │   ├── .rustc_info.json
│   │   └── CACHEDIR.TAG
│   │
│   ├── Cargo.lock
│   └── Cargo.toml
│
├── migrations/
│
├── public/
│   ├── pkg/
│   ├── sprites/
│   ├── courtyard.js
│   ├── index.html
│   └── vector-preview.js
│
├── server/
│   ├── src/
│   ├── target/
│   ├── Cargo.lock
│   ├── Cargo.toml
│   └── game.db
│
└── .gitignore
```

### 3.1 Directory Description

**`assets/sprites/`**

Menyimpan aset visual asli yang digunakan dalam permainan.

Contoh:
- Sprite robot utama.
- Sprite monster.
- Sprite drone patroli.
- Sprite laser.
- Sprite lingkungan luar angkasa.
- Sprite item dan komponen.

**`docs/`**

Menyimpan dokumentasi pengembangan proyek.

Dokumentasi yang disarankan:
- Game Design Document (GDD).
- Technical Design Document (TDD).
- Dokumentasi penerapan Vektor.
- Dokumentasi Basis dan Span.
- Dokumentasi Rantai Markov.
- Hasil pengujian dan laporan proyek.

**`game_wasm/`**

Merupakan direktori utama pengembangan game menggunakan Rust.

`src/` digunakan untuk menyimpan source code game.

`target/` merupakan direktori hasil kompilasi Cargo. Direktori ini dihasilkan secara otomatis dan tidak perlu dimodifikasi secara manual.

`Cargo.toml` menyimpan konfigurasi package dan dependencies.

`Cargo.lock` menyimpan versi dependency yang digunakan.

**`migrations/`**

Menyimpan file SQL untuk perubahan struktur database.

Contoh:
- Pembuatan tabel pemain.
- Pembuatan tabel progres permainan.
- Pembuatan tabel leaderboard.

**`public/`**

Merupakan direktori aplikasi web yang diakses browser.

| File | Fungsi |
|---|---|
| `index.html` | Halaman utama game |
| `courtyard.js` | Integrasi JavaScript dan game WebAssembly |
| `vector-preview.js` | Visualisasi atau preview mekanik vektor |
| `sprites/` | Aset gambar untuk browser |
| `pkg/` | Hasil packaging WebAssembly |

**`server/`**

Menyimpan backend menggunakan Rust.

| File | Fungsi |
|---|---|
| `src/` | Source code backend |
| `target/` | Hasil kompilasi backend |
| `Cargo.toml` | Konfigurasi package |
| `Cargo.lock` | Versi dependency |
| `game.db` | Database SQLite |

**`.gitignore`**

Mengatur file dan direktori yang tidak perlu dimasukkan ke Git.

---

## 4. Game Mechanics

### 4.1 Robot Movement

Robot menggunakan sistem pergerakan 2D Top-Down.

Kontrol permainan:

| Input | Fungsi |
|---|---|
| W | Bergerak ke atas |
| A | Bergerak ke kiri |
| S | Bergerak ke bawah |
| D | Bergerak ke kanan |
| Shift | Berlari |
| Space | Serangan melee |
| E | Interaksi |
| Esc | Pause |

Pergerakan robot menggunakan normalisasi vektor agar kecepatan diagonal tetap konsisten.

### 4.2 Energy System

Robot memiliki energi listrik dengan kapasitas maksimum 100.

| Aktivitas | Perubahan Energi |
|---|---|
| Diam selama 5 detik | +2 |
| Berjalan | Tidak berkurang |
| Berlari | -5 per detik |
| Energi habis | Tidak dapat berlari |

Energi dan HP merupakan dua sistem yang berbeda.

### 4.3 HP / Durability System

HP menunjukkan daya tahan robot.

| Sumber Kerusakan | Damage |
|---|---:|
| Terkena laser | 20 |
| Serangan monster ringan | 15 |
| Serangan monster berat | 30 |
| Jatuh ke luar angkasa | Instant Death |

Ketika HP mencapai 0, robot akan mati dan kembali ke checkpoint yang sesuai.

### 4.4 Melee Combat

Robot menggunakan serangan jarak dekat untuk mengalahkan monster.

Parameter awal:

| Parameter | Nilai |
|---|---:|
| Damage | 20 |
| Cooldown | 0.8 detik |
| Attack Duration | 0.2 detik |
| Attack Range | 1 unit |

---

## 5. Mathematical Implementation

Salah satu tujuan utama proyek adalah menerapkan materi matematika ke dalam mekanik permainan.

### 5.1 Chapter 3 — Vector

Konsep vektor digunakan untuk:

- Pergerakan robot.
- Normalisasi gerakan diagonal.
- Rotasi laser drone.
- Deteksi arah serangan.
- Proyeksi gerakan terhadap dinding.
- Perhitungan kecepatan dan sliding pada oli.

Contoh normalisasi:

```text
direction = (x, y)
normalized_direction = direction / length(direction)
velocity = normalized_direction * speed
```

Contoh vektor laser:

```text
laser_direction = (
    cos(angle),
    sin(angle)
)
```

### 5.2 Chapter 4 — Basis and Span

Konsep Basis dan Span digunakan pada sistem hacking komputer.

Pemain harus mencari cipher vector dan memasukkan bobot koordinat yang tepat.

Contoh:

```text
Target = (7, 5)

Cipher A = (1, 1)
Cipher B = (2, 1)

a * Cipher A + b * Cipher B = Target

a = 3
b = 2
```

Jika kombinasi linear menghasilkan target yang benar, komputer berhasil diretas dan gerbang terbuka.

Kedua cipher harus bebas linear agar dapat menjadi basis R².

### 5.3 Chapter 5 — Markov Chain

Konsep Rantai Markov digunakan untuk mengatur perilaku drone patroli.

Drone memiliki tiga kondisi:

1. Patrol.
2. Suspicious.
3. Alert.

Contoh matriks transisi:

```text
        Patrol  Suspicious  Alert

Patrol    0.7       0.2      0.1
Suspicious 0.2      0.6      0.2
Alert     0.1       0.2      0.7
```

Perubahan kondisi dilakukan berdasarkan probabilitas transisi.

---

## 6. Development Milestones

Pengembangan game dibagi menjadi enam milestone.

### Milestone 1 — Core Gameplay & Movement

**Tujuan:** Membuat fondasi permainan dan sistem pergerakan robot.

Tasks:

- [ ] Membuat struktur project Rust.
- [ ] Mengatur WebAssembly.
- [ ] Membuat HTML5 Canvas.
- [ ] Membuat sprite robot.
- [ ] Mengimplementasikan WASD movement.
- [ ] Mengimplementasikan normalisasi vektor.
- [ ] Membuat kamera Top-Down.
- [ ] Membuat collision dinding.
- [ ] Membuat Starting Base.

**Expected Output:**

Robot dapat bergerak di dalam ruangan dan tidak menembus dinding.

### Milestone 2 — Robot Status System

**Tujuan:** Mengimplementasikan sistem status robot.

Tasks:

- [ ] Membuat HP / Durability System.
- [ ] Membuat Electric Energy System.
- [ ] Membuat pengurangan energi ketika berlari.
- [ ] Membuat regenerasi energi.
- [ ] Membuat pembatasan lari ketika energi habis.
- [ ] Membuat HUD HP dan energi.
- [ ] Membuat sistem kematian.
- [ ] Membuat sistem respawn.

**Expected Output:**

Robot memiliki HP dan energi yang berfungsi sesuai aturan permainan.

### Milestone 3 — Laser Corridor & Vector Mechanics

**Tujuan:** Membuat lingkungan berbahaya dengan penerapan konsep vektor.

Tasks:

- [ ] Membuat Laser Corridor.
- [ ] Membuat drone patroli.
- [ ] Membuat laser berputar.
- [ ] Membuat deteksi tabrakan laser.
- [ ] Membuat pengurangan HP ketika terkena laser.
- [ ] Mengimplementasikan proyeksi vektor terhadap dinding.
- [ ] Membuat genangan oli.
- [ ] Membuat efek sliding.
- [ ] Membuat lubang luar angkasa.
- [ ] Membuat sistem respawn akibat jatuh.

**Expected Output:**

Robot dapat melewati lorong dengan berbagai rintangan yang menggunakan perhitungan vektor.

### Milestone 4 — Salvage & Hacking System

**Tujuan:** Membuat sistem pengumpulan komponen dan puzzle Basis & Span.

Tasks:

- [ ] Membuat Salvage Room.
- [ ] Membuat item cipher vector.
- [ ] Membuat random item spawning.
- [ ] Membuat sistem pengambilan item.
- [ ] Membuat inventory.
- [ ] Membuat komputer hacking.
- [ ] Mengimplementasikan linear combination.
- [ ] Memvalidasi basis dan span.
- [ ] Membuat gerbang besi.
- [ ] Membuka gerbang ketika jawaban benar.

**Expected Output:**

Pemain harus mengumpulkan cipher dan menyelesaikan puzzle untuk membuka gerbang.

### Milestone 5 — Markov & Boss Battle

**Tujuan:** Membuat perilaku probabilistik musuh dan sistem pertarungan.

Tasks:

- [ ] Membuat kondisi Patrol.
- [ ] Membuat kondisi Suspicious.
- [ ] Membuat kondisi Alert.
- [ ] Mengimplementasikan matriks probabilitas transisi.
- [ ] Membuat sistem melee.
- [ ] Membuat animasi serangan.
- [ ] Membuat monster utama.
- [ ] Membuat HP monster.
- [ ] Membuat pola serangan monster.
- [ ] Membuat sistem damage.
- [ ] Membuat checkpoint Boss Gate.
- [ ] Membuat kondisi kemenangan.

**Expected Output:**

Pemain dapat melawan monster dengan sistem pertarungan dan AI berbasis Rantai Markov.

### Milestone 6 — Integration & Finalization

**Tujuan:** Mengintegrasikan seluruh mekanik menjadi game yang dapat dimainkan melalui browser.

Tasks:

- [ ] Mengintegrasikan seluruh level.
- [ ] Membuat menu utama.
- [ ] Membuat menu pause.
- [ ] Membuat Game Over Screen.
- [ ] Membuat Victory Screen.
- [ ] Menambahkan animasi.
- [ ] Menambahkan efek suara.
- [ ] Mengoptimalkan WebAssembly.
- [ ] Menguji seluruh mekanik.
- [ ] Melakukan build WebAssembly.
- [ ] Melakukan pengujian browser.
- [ ] Melakukan deployment.

**Expected Output:**

Mecha Salvager dapat dimainkan melalui browser dengan seluruh mekanik berfungsi.

---

## 7. Development Environment Setup

### 7.1 Prerequisites

Pastikan perangkat pengembangan telah memiliki:

- Rust Toolchain.
- Cargo.
- wasm32-unknown-unknown target.
- wasm-pack.
- Browser modern.
- Git.

### 7.2 Install Rust

Instal Rust melalui rustup:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

Periksa instalasi:

```bash
rustc --version
cargo --version
```

### 7.3 Install WebAssembly Target

```bash
rustup target add wasm32-unknown-unknown
```

### 7.4 Install wasm-pack

```bash
cargo install wasm-pack
```

Periksa instalasi:

```bash
wasm-pack --version
```

### 7.5 Install Project Dependencies

Masuk ke direktori game:

```bash
cd game_wasm
```

Jalankan:

```bash
cargo check
```

Untuk memeriksa target WebAssembly:

```bash
cargo check --target wasm32-unknown-unknown
```

---

## 8. Build and Run

### 8.1 Build WebAssembly

Dari root project:

```bash
wasm-pack build game_wasm \
    --target web \
    --out-dir ../public/pkg
```

Perintah tersebut mengompilasi game Rust menjadi package WebAssembly yang dapat digunakan oleh browser.

### 8.2 Run Web Application

Jalankan static web server dari root project.

Contoh menggunakan Python:

```bash
python3 -m http.server 8000 --directory public
```

Buka browser:

```text
http://localhost:8000
```

Pastikan file `public/index.html` mengimpor JavaScript package hasil build WebAssembly.

### 8.3 Run Rust Backend

Jika backend sudah dikonfigurasi:

```bash
cd server
cargo run
```

Backend dijalankan secara terpisah dari game WebAssembly.

---

## 9. Testing

Setiap mekanik harus melalui pengujian sebelum milestone dianggap selesai.

| Modul | Skenario Pengujian | Expected Result |
|---|---|---|
| Movement | Gerakan diagonal | Kecepatan konsisten |
| Collision | Robot menabrak dinding | Robot tidak menembus dinding |
| Energy | Robot berlari | Energi berkurang |
| Energy | Robot diam 5 detik | Energi bertambah 2 |
| HP | Robot terkena laser | HP berkurang 20 |
| Vector | Robot terkena laser | Deteksi posisi tepat |
| Basis & Span | Koordinat benar | Gerbang terbuka |
| Basis & Span | Koordinat salah | Gerbang tetap tertutup |
| Markov | Transisi berulang | Frekuensi mendekati probabilitas |
| Combat | Robot menyerang monster | HP monster berkurang |
| Checkpoint | Robot mati di Boss Arena | Respawn di Boss Gate |

---

## 10. Git Workflow

Gunakan Git untuk mengelola perubahan source code.

Contoh:

```bash
git add .
git commit -m "feat: implement robot movement"
git push origin main
```

Rekomendasi format commit:

| Prefix | Penggunaan |
|---|---|
| `feat:` | Menambahkan fitur |
| `fix:` | Memperbaiki bug |
| `docs:` | Memperbarui dokumentasi |
| `refactor:` | Merapikan kode |
| `test:` | Menambahkan pengujian |
| `style:` | Perubahan visual atau formatting |

Sebaiknya setiap anggota bekerja pada branch masing-masing sebelum menggabungkan perubahan ke branch utama.

---

## 11. Development Principles

Prinsip pengembangan yang harus diperhatikan:

1. Setiap mekanik harus dibuat secara modular.
2. Hindari menggabungkan seluruh logika permainan ke satu file.
3. Gunakan Rust untuk logika gameplay utama.
4. Gunakan JavaScript untuk integrasi browser.
5. Pastikan perhitungan matematika dapat diuji secara terpisah.
6. Setiap milestone harus memiliki hasil yang dapat didemonstrasikan.
7. Jangan memasukkan direktori hasil build ke Git.
8. Pastikan game dapat berjalan melalui browser sebelum melakukan deployment.

---

## 12. Project Goals

Tujuan akhir pengembangan Mecha Salvager adalah menghasilkan game 2D Top-Down berbasis WebAssembly yang:

- Dapat dimainkan melalui browser.
- Memiliki sistem pergerakan dan pertarungan robot.
- Memiliki mekanik rintangan berbasis vektor.
- Memiliki puzzle matematika berbasis Basis dan Span.
- Memiliki AI musuh berbasis Rantai Markov.
- Memiliki sistem HP, energi, dan checkpoint.
- Memiliki alur permainan dari Starting Base hingga Boss Arena.

**Mecha Salvager — Explore. Salvage. Survive. Defeat the Unknown.**