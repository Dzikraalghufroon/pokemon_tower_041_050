

|   25TI2103  •  ALJABAR LINEAR (PRAKTIKUM) Jobsheet Praktikum Sprint 05 • Puncak Menara Mata Kuliah: Aljabar Linear (Praktikum) / Linear Algebra (Practicum) Kode / SKS / Sifat: 25TI2103  •  1 SKS  •  Wajib  •  Semester III Program Studi: Sarjana Terapan (D4) Teknik Informatika \- JTK Penyusun: Muhammad Rizqi Sholahuddin Referensi Teori: Elementary Linear Algebra, edisi ke-11 (Howard Anton dan Chris Rorres) Paket Starter: Paket praktikum Sprint 05 di Microsoft Teams Pengumpulan & Nilai: Microsoft Teams (Assignments \- LMS Kampus) Jurusan Teknik Komputer & Informatika  •  Kelompok Multimedia     \|     Sprint 05 • Vector Valley |
| :---- |

# **1\. Identitas, Tujuan & Persiapan**

Dalam satu pekan, kerjakan praktikum individu ini. Lengkapi tujuh fungsi Rust untuk menguji subruang, membentuk basis ortonormal, menerapkan transformasi linear, serta menghitung nilai dan vektor eigen. Uji tiga lantai menara dan kumpulkan satu jobsheet.

## **1.1 Identitas Mahasiswa**

| Field Identitas | Isian Mahasiswa |
| :---- | :---- |
| **Nama Lengkap** | 【Isi Nama Lengkap】 |
| **NIM** | 【Isi NIM】 |
| **Kelas / Kelompok** | 【Isi Kelas / Kelompok】 |
| **Username Akun Uji (server/game.db)** | 【Isi username akun uji】 |
| **Nama File Pengumpulan (MS Teams)** | Sprint05\_NIM\_Nama.docx |
| **Tanggal Pengumpulan** | \_\_\_\_ / \_\_\_\_ / \_\_\_\_\_\_ |

## **1.2 Peta Tugas & Bobot Penilaian**

| Bagian | Komponen Tugas & Target Utama | Bobot |
| :---- | :---- | :---: |
| **2** | Tujuh fungsi aljabar linear dan hasil tes Rust | 40% |
| **3** | Build WASM dan pengujian tiga lantai | 20% |
| **4** | Pemulihan progres tiga lantai setelah login ulang | 20% |
| **5** | Satu perhitungan manual dan interpretasi | 20% |
|  | **Total** | **100%** |

## **1.3 Persiapan lingkungan lokal**

Ekstrak seluruh paket. Siapkan Rust, Cargo, perangkat build C/C++, dan wasm-pack. Dari folder yang memuat README, jalankan rustup target add wasm32-unknown-unknown.

| Komponen | Perintah Cek | Versi / Output | Status |
| :---- | :---- | :---- | :---: |
| **Rust & Cargo** | rustc \--version cargo \--version | 【Isi versi】 | ☐ |
| **Target WASM** | rustup target list \--installed | 【Isi nama target】 | ☐ |
| **wasm-pack** | wasm-pack \--version | 【Isi versi】 | ☐ |

# **2\. Implementasi & Uji Rust \[40%\]**

## **2.1 Kontrak tujuh fungsi**

Lengkapi game\_wasm/src/tower.rs. Pertahankan kontrak fungsi dan tes asli. Gunakan toleransi EPS \= 10⁻⁶ sesuai kontrak.

| Fungsi Rust | Kaitan dengan panel | Hasil yang harus diuji |
| :---- | :---- | :---- |
| **is\_subspace\_under\_samples** | L1 · subruang | Periksa nol dan ketertutupan jumlah serta hasil kali skalar pada sampel anggota. |
| **gram\_schmidt\_3d** | L1 · kristal | Hasilkan basis ortonormal di ℝ³. Kembalikan None untuk vektor bergantung linear atau masukan tak berhingga. |
| **apply\_linear\_transform** | L2 · arah laser | Hitung A v dengan dua kolom A sebagai masukan. |
| **apply\_matrix\_operator** | L2 · panel kontrol | Hitung A M B. Matriks 2 × 2 disimpan per baris. |
| **eigenvalues\_2x2** | L3 · perisai | Urutkan nilai eigen riil secara menaik. Tangani akar kembar dan kembalikan None untuk akar kompleks. |
| **eigenspace\_basis\_2x2** | L3 · ruang eigen | Kembalikan satu solusi nonnol dari (A \- λI)x ≈ 0 atau None bila λ bukan nilai eigen. |
| **verify\_eigenvector** | L3 · serangan | Uji ‖A v \- λv‖ ≤ tol × ‖v‖. Tolak vektor nol, masukan tak berhingga, dan toleransi negatif. |

## **2.2 Hasil pengujian**

Dari folder game\_wasm, jalankan cargo test \--locked. Perbaiki fungsi jika tes gagal, lalu ulangi. Tempel satu tangkapan layar terminal pada kotak berikut.

| KOTAK BUKTI 2.1 \- UJI RUST |
| ----- |
| *【Tempel tangkapan layar terminal yang memperlihatkan ringkasan hasil tes Rust】* |

# **3\. Build WASM & Uji Tiga Lantai \[20%\]**

Setelah tes lulus, jalankan perintah berikut dari game\_wasm. Setiap kali mengubah Rust, ulangi build WASM, hentikan server dengan Ctrl+C, jalankan kembali server, lalu muat ulang halaman.

| wasm-pack build \--target web \--out-dir ../public/pkgcd ../servercargo run \--locked |
| :---- |

Biarkan server berjalan. Buka http\://localhost:43108/ dan login dengan nama akun lokal yang baru. Gerakkan Penjinak dengan WASD atau panah. Dekati pintu menara di pelataran, lalu tekan E atau gunakan tombol interaksi. Dekati panel di dinding utara. Di lantai 1 dan 2, gunakan pintu kanan setelah jawaban terverifikasi.

## **3.1 Masuk dan uji panel**

| Panel | Jawaban yang dimasukkan | Tangkapan layar respons | Cek |
| :---- | ----- | :---- | :---: |
| **L1 · Altar Ortonormal** | Isi klasifikasi subruang dan komponen hasil Gram-Schmidt. | 【Tempel gambar kristal setelah panel terverifikasi】 | ☐ |
| **L2 · Ruang Cermin** | Isi A v dan A M B per baris. Arah A v terverifikasi menggerakkan laser ke reseptor. | 【Tempel gambar laser mencapai reseptor】 | ☐ |
| **L3 · Guardian Eigen** | Pilih Coba serangan biasa dan amati pantulan. Kirim dua pasangan eigen dengan nilai menaik. Satu pengiriman terverifikasi memicu tiga pukulan visual berurutan. | 【Tempel gambar Guardian kalah setelah ketiga pukulan selesai】 | ☐ |
| **Uji penolakan** | Di satu panel, coba jawaban keliru sebelum jawaban benar. | 【Tempel gambar pesan penolakan】 | ☐ |
|  | **KOTAK BUKTI 3.1 \- BUILD WASM** |  |  |
|  | *【Tempel satu tangkapan layar terminal yang memperlihatkan build WASM berhasil】* |  |  |

# **4\. Verifikasi Progres Akun \[20%\]**

Setelah Guardian kalah, ambil tangkapan layar pertama di dalam menara ketika terlihat 3/3 tingkat. Hentikan server dengan Ctrl+C. Dari folder server, jalankan cargo run \--locked dan muat ulang http\://localhost:43108/. Login dengan akun yang sama, masuk kembali ke menara, lalu ambil tangkapan layar kedua saat terlihat 3/3 tingkat.

## **4.1 Status sebelum dan sesudah restart**

| Ruangan | Sebelum restart | Sesudah login ulang | Cek |
| :---- | :---- | :---- | :---: |
| **L1 \- L3** | 【Tempel gambar 3/3 tingkat sebelum server dihentikan】 | 【Tempel gambar baru 3/3 tingkat sesudah login ulang】 | ☐ |

## **4.2 Catatan pemulihan progres**

Tempel dua gambar yang diambil pada waktu berbeda pada tabel di atas. Jaga kerahasiaan kata sandi.

| ISIAN 4.2 \- PERBANDINGAN PROGRES AKUN |
| ----- |
| *【Tulis apakah ketiga lantai tetap terverifikasi setelah login ulang】* |

# **5\. Satu Perhitungan Manual \[20%\]**

| ISIAN 5.1 \- SATU PERHITUNGAN DARI PANEL PILIHAN |
| :---- |
| *Pilih satu operasi dari satu panel. Salin data soal, tulis langkah hitung tangan, lalu catat hasilnya. Bandingkan hasil tersebut dengan keluaran fungsi Rust atau respons panel dan jelaskan kecocokan atau penyebab selisihnya.Untuk berlatih, coba Gram-Schmidt dengan (3, 4, 0), (0, 5, 0), (1, 1, 2\) atau hitung pasangan eigen matriks \[\[5, 2\], \[2, 2\]\]. Gunakan data panel pilihan untuk laporan yang dikumpulkan.* |

# **6\. Checklist Pengumpulan & Lembar Penilaian**

## **6.1 Checklist Mandiri (Microsoft Teams Assignments)**

Simpan sebagai Sprint05\_NIM\_Nama.docx. Di Microsoft Teams, buka kelas → Tugas / Assignments → Sprint 05\. Lampirkan jobsheet terisi dan tower.rs beserta tes tambahan jika disimpan terpisah. Pilih Turn in / Serahkan, lalu periksa status penyerahan.

| No. | Item Kelengkapan | Lokasi Verifikasi | Cek |
| :---: | :---- | :---- | :---: |
| 1 | Tujuh fungsi terisi dan tes asli lulus. | tower.rs dan bagian 2 | ☐ |
| 2 | Build berhasil dan tiga bukti respons lantai tertempel. | Bagian 3 | ☐ |
| 3 | Satu tangkapan layar penolakan tertempel. | Bagian 3 | ☐ |
| 4 | Dua tangkapan layar berbeda terlampir untuk perbandingan progres. | Bagian 4 | ☐ |
| 5 | Satu hitungan manual dan interpretasi. | Bagian 5 | ☐ |

## **6.2 Rubrik Penilaian Dosen**

| Kriteria Penilaian | Bobot | Indikator Utama | Nilai | Skor |
| :---- | ----- | :---- | :---: | :---: |
| **Matematika & uji** | 40% | Tujuh fungsi memenuhi kontrak dan tes lulus. |  |  |
| **Puzzle WASM** | 20% | Build berhasil, ketiga lantai selesai, dan ada bukti penolakan. |  |  |
| **Persistensi** | 20% | Dua gambar menunjukkan progres sebelum restart dan sesudah login ulang dengan akun yang sama. |  |  |
| **Analisis** | 20% | Langkah hitung tepat dan perbandingan dengan hasil program dijelaskan. |  |  |
| **Total** | **100%** |  |  |  |
|  | **CATATAN PENILAI & PENGESAHAN** |  |  |  |
|  | *Catatan dosen/asisten  【Isi umpan balik】* Dinilai oleh \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_    Tanggal \_\_\_\_ / \_\_\_\_ / \_\_\_\_\_\_ |  |  |  |

