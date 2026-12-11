## 3. Build WebAssembly & Pengujian Puzzle [20%]

Setelah semua uji lulus, kompilasi WASM dan jalankan server. Akun baru mulai di Lantai 2 pada $(32, 112)$. Gunakan akun uji yang ada jika jembatan masih tertutup. Jika sudah terbuka, buat akun uji baru.

```bash
# Dari folder game_wasm
wasm-pack build --target web --out-dir ../public/pkg
cd ../server
cargo run --locked
# Buka http://localhost:3000
```

Status eksekusi: `cargo test --locked` di `game_wasm/` menghasilkan **7 passed, 0 failed**; `wasm-pack build --target web --out-dir ../public/pkg` selesai; server aktif di `http://localhost:3000`.

Perhitungan untuk C lalu D dengan target $(4, 2)$: $\det B = 1(-1) - 1(1) = -2$, $c_1 = \dfrac{4(-1) - 2(1)}{-2} = 3$, $c_2 = \dfrac{1(2) - 4(1)}{-2} = 1$, sehingga $3(1,1) + 1(1,-1) = (4,2)$.

### 3.1 Tabel Pengamatan Gameplay

| Skenario | Langkah Pengujian | Hasil Pengamatan | Cek |
| :--- | :--- | :--- | :---: |
| **Pungut item** | Gunakan WASD atau tombol panah. Dekati kotak kuning untuk memungut A, B, C, dan D. | Inventori menampilkan A $(1,2)$, B $(2,4)$, C $(1,1)$, D $(1,-1)$. | ☐ |
| **Basis dependen** | Di tepi barat sungai, dekat $(176, 112)$, klik *Periksa jembatan*. Pilih A lalu B. | $\det[A\ B] = 1(4)-2(2)=0$; pesan "Vektor dependen. Pasangan ini tidak membentang ℝ².", tombol *Buka jembatan* tetap nonaktif. | ☐ |
| **Basis valid** | Pilih C lalu D untuk target $(4, 2)$. | $\det[C\ D] = -2$; pesan "Basis valid. Masukkan koordinat target dalam urutan kolom di atas.", tombol *Buka jembatan* aktif. | ☐ |
| **Koordinat salah** | Kirim koefisien yang salah. Ambil bukti 3.2B sebelum mencoba lagi. | $c_1=3$, $c_2=-1$ memberi titik akhir pratinjau $(2,4)$; pesan "Koordinat belum tepat. Hitung kembali c₁b₁ + c₂b₂ untuk target (4, 2).", jembatan tetap tertutup. | ☐ |
| **Koordinat benar** | Masukkan hasil perhitungan untuk C lalu D. Seberangi sungai. | $c_1=3$, $c_2=1$; $3(1,1)+1(1,-1)=(4,2)$. Panel tertutup, jembatan terbuka, pemain tiba di tepi timur. | ☐ |

Centang kolom **Cek** setelah kamu verifikasi langsung di peramban.

#### KOTAK BUKTI 3.1 - BUILD WASM & SERVER

> *[Tempelkan tangkapan layar terminal saat build selesai dan server berjalan.]*
> Simpan gambar sebagai `docs/bukti_sprint2/3.1-build-server.png`, lalu ganti baris ini dengan `![Build WASM dan server](docs/bukti_sprint2/3.1-build-server.png)`.

---

### 3.2 Bukti Puzzle Jembatan

#### KOTAK BUKTI 3.2A - VEKTOR DEPENDEN

> *[Tempelkan tangkapan layar panel puzzle yang menampilkan pilihan A dan B beserta pesan penolakan.]*
> Simpan sebagai `docs/bukti_sprint2/3.2A-dependen.png`, lalu ganti baris ini dengan `![Bukti 3.2A](docs/bukti_sprint2/3.2A-dependen.png)`.

#### KOTAK BUKTI 3.2B - BASIS VALID, KOORDINAT SALAH

> *[Tempelkan tangkapan layar percobaan gagal. Tampilkan C lalu D, kedua koefisien, pesan “Koordinat belum tepat”, serta pratinjau dengan titik akhir yang meleset dari bendera $(4, 2)$.]*
> Simpan sebagai `docs/bukti_sprint2/3.2B-salah.png`, lalu ganti baris ini dengan `![Bukti 3.2B](docs/bukti_sprint2/3.2B-salah.png)`.

#### KOTAK BUKTI 3.2C - JEMBATAN TERBUKA

> *[Kirim koordinat yang benar. Setelah panel tertutup, seberangi jembatan. Tempelkan tangkapan layar jembatan terbuka dan pemain di tepi timur.]*
> Simpan sebagai `docs/bukti_sprint2/3.2C-buka.png`, lalu ganti baris ini dengan `![Bukti 3.2C](docs/bukti_sprint2/3.2C-buka.png)`.