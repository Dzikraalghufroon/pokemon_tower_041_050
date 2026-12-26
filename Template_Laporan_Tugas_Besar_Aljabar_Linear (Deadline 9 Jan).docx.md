**LAPORAN TUGAS BESAR**  
**PRAKTIKUM ALJABAR LINEAR**

25TI2103

![][image1]

PERMAINAN BERBASIS ALJABAR LINEAR

**\[Judul permainan\]**

| Disusun oleh | Dzikra Alghufroon 251524041 Haidar Azka 251524050 |
| :---- | :---- |
| Kelas | \[Kelas\] |
| Dosen pengampu | \[Nama dosen pengampu\] |

**PROGRAM STUDI D4 TEKNIK INFORMATIKA**  
**JURUSAN TEKNIK KOMPUTER DAN INFORMATIKA**  
**POLITEKNIK NEGERI BANDUNG**

\[Kota, bulan, dan tahun\]

# **Ringkasan** {#ringkasan}

*\[Dalam 150–200 kata, jelaskan tema dan tujuan permainan, materi aljabar linear yang diterapkan, cara pengujian, satu hasil kuantitatif, dan kesimpulan utama.\]*

*\[Kata kunci: tiga sampai lima istilah aljabar linear yang paling menonjol dalam permainan.\]*

**DAFTAR ISI**

[Ringkasan	I](#ringkasan)

Ringkasan	2

Bab 1\. Pendahuluan	2

1.1 Latar Belakang	2

1.2 Rumusan Masalah	3

1.3 Tujuan dan Batasan	3

Bab 2\. Landasan Teori dan Pemodelan	3

2.1 Konsep dan Definisi	3

2.2 Persamaan Pokok	4

2.3 Simbol dan Satuan	4

2.4 Pemodelan Permainan	4

Bab 3\. Perancangan dan Implementasi	5

3.1 Deskripsi Permainan	5

3.2 Keterkaitan Materi dengan Mekanik Permainan	5

3.3 Implementasi	5

Bab 4\. Perhitungan, Pengujian, dan Pembahasan	6

4.1 Ketercakupan Materi	6

4.2 Analisis Matriks, Determinan, Invers, dan SPL	6

4.3 Analisis Vektor dan Transformasi Linear	7

4.4 Analisis Ruang Vektor, Subruang, dan Basis	9

4.5 Analisis Nilai Eigen, Vektor Eigen, dan Ruang Eigen	10

4.7 Eksperimen Perubahan Parameter	12

4.8 Pengujian Permainan dan Penyimpanan	13

Bab 5\. Kesimpulan dan Saran	13

Daftar Pustaka	13

Lampiran	14

Lampiran A. Petunjuk Menjalankan Program	14

Lampiran B. Keluaran Uji dan Bukti Basis Data	14

Lampiran C. Daftar Aset dan Lisensi	14

Lampiran D. Pembagian Kontribusi	15

*Catatan: daftar isi disusun dengan field. Setelah menyunting dokumen, klik kanan daftar isi lalu pilih Update Field.*

# **Bab 1\. Pendahuluan**

## **1.1 Latar Belakang**

*\[Jelaskan mengapa konsep aljabar linear dapat dimainkan. Sebutkan keputusan dalam permainan yang bergantung pada perhitungan matriks, vektor, atau transformasi linear.\]*

## **1.2 Rumusan Masalah**

*\[Tuliskan pertanyaan yang dapat dijawab melalui permainan dan pengujian, misalnya bagaimana suatu metode menentukan hasil yang dilihat pemain.\]*

## **1.3 Tujuan dan Batasan**

*\[Nyatakan tujuan permainan, ukuran keberhasilan, lingkup peta dan mekanik, serta asumsi model yang dipakai.\]*

# **Bab 2\. Landasan Teori dan Pemodelan**

## **2.1 Konsep dan Definisi**

*\[Definisikan matriks, operasi matriks, determinan, invers, SPL, vektor, ruang vektor, subruang, basis, hasil kali dalam, transformasi linear, nilai dan vektor eigen sesuai penggunaannya. Cantumkan sumber untuk setiap konsep. Jelaskan konvensi koordinat dan toleransi numerik yang dipakai program.\]*

## **2.2 Persamaan Pokok**

*\[Tuliskan persamaan yang digunakan permainan sebagai persamaan matematika yang dapat disunting. Tambahkan atau kurangi baris sesuai kebutuhan.\]*

Tabel 2-1 Persamaan pokok dalam permainan

| No. | Persamaan | Kegunaan |
| :---: | :---: | ----- |
| 1 | $A\ x\ =\ b$ | Sistem persamaan linear (SPL) non-homogen |
| 2 | $det\ (A)\ =\ ad\ -\ bc$ | Determinan matriks 2×2 |
| 3 | $[\ A\ |\ I\ ]\ →\ [\ I\ |\ {A}^{-1}\ ]$ | Invers dengan eliminasi Gauss-Jordan |
| 4 | $A\ x\ =\ 0$ | SPL homogen |
| 5 | ${proj}_{u}\ v\ =\ \frac{u\ ·\ v}{u\ ·\ u}\ u$ | Proyeksi vektor v pada vektor u |
| 6 | $u\ ×\ v$ | Hasil kali silang dua vektor di ℝ³ |
| 7 | $B\ c\ =\ 0$ | Uji bebas linear dan kombinasi linear |
| 8 | ${u}_{k}\ =\ {v}_{k}\ -\ Σ\ {proj}_{uj}\ ({v}_{k})$ | Langkah Gram-Schmidt |
| 9 | $T(u\ +\ v)\ =\ T(u)\ +\ T(v)$ | Sifat linearitas transformasi |
| 10 | $A\ v\ =\ λ\ v$ | Persamaan nilai eigen |

## **2.3 Simbol dan Satuan**

Tabel 2-2 Simbol, makna, dan satuannya

| Simbol | Makna matematis | Makna dalam permainan | Dimensi atau satuan |
| :---: | ----- | ----- | ----- |
| A | Matriks koefisien | … | … |
| x, b | Vektor variabel dan vektor konstanta | … | … |
| det(A) | Determinan matriks A | … | … |
| A⁻¹ | Invers matriks A | … | … |
| u, v | Vektor pada ℝ² atau ℝ³ | … | … |
| u · v | Hasil kali dalam | … | … |
| u × v | Hasil kali silang | … | … |
| B | Himpunan vektor yang diuji sebagai basis | … | … |
| Q | Matriks ortonormal hasil Gram-Schmidt | … | … |
| T | Transformasi linear | … | … |
| λ, v | Nilai eigen dan vektor eigen | … | … |

## **2.4 Pemodelan Permainan**

*\[Gambarkan alur dari tindakan pemain ke model matematika, perubahan keadaan permainan, dan tampilan di layar.\]*

Gambar 2-1 Alur tindakan pemain ke model matematika

# **Bab 3\. Perancangan dan Implementasi**

## **3.1 Deskripsi Permainan**

*\[Tema permainan bebas. Jelaskan alur permainan, peta atau arena, tokoh, serta cara pemain berinteraksi. Masukkan peta dan alur misi sebagai gambar.\]*

## **3.2 Keterkaitan Materi dengan Mekanik Permainan**

*\[Isi satu baris untuk setiap topik. Jelaskan momen ketika topik muncul dalam permainan, masukan pemain, fungsi program yang menghitung, serta dampak yang terlihat.\]*

Tabel 3-1 Pemetaan materi aljabar linear ke mekanik permainan

| Topik | Materi | Momen dalam permainan | Masukan pemain | Fungsi dan berkas | Dampak dan data tersimpan |
| :---: | ----- | ----- | ----- | ----- | ----- |
| T01 | Pengantar aljabar linear: matriks, vektor, transformasi linear, operasi matriks, dan SPL dua variabel | … | … | … | … |
| T02 | Determinan matriks melalui dua metode dan aturan Cramer | … | … | … | … |
| T03 | Invers matriks dengan eliminasi Gauss-Jordan | … | … | … | … |
| T04 | SPL non-homogen dan tiga tipe solusinya | … | … | … | … |
| T05 | SPL homogen: solusi trivial dan non-trivial | … | … | … | … |
| T06 | Studi kasus dan pola persoalan matriks | … | … | … | … |
| T07 | Vektor dan operasi dasarnya: scaling, proyeksi, hasil kali dalam, hasil kali silang | … | … | … | … |
| T08 | Kombinasi linear dan ruang vektor | … | … | … | … |
| T09 | Subruang vektor | … | … | … | … |
| T10 | Basis, dimensi, bebas linear, rank dan nulitas | … | … | … | … |
| T11 | Ruang hasil kali dalam dan proses Gram-Schmidt | … | … | … | … |
| T12 | Transformasi linear pada vektor dan matriks | … | … | … | … |
| T1 | Nilai eigen, vektor eigen, dan ruang eigen | … | … | … | … |

## **3.3 Implementasi**

*\[Jelaskan arsitektur program, cara bingkai animasi ditentukan dari keadaan permainan, serta cara hasil perhitungan ditampilkan dan disimpan. Bedakan komponen bawaan dengan pekerjaan mahasiswa.\]*

# **Bab 4\. Perhitungan, Pengujian, dan Pembahasan**

## **4.1 Ketercakupan Materi**

*\[Isi satu baris untuk setiap topik. Sebutkan metode yang dipakai, halaman tempat perhitungan manual ditulis, dan rujukan gambar atau keluaran uji.\]*

Tabel 4-1 Ketercakupan seluruh materi

| Topik | Materi | Metode yang digunakan | Halaman perhitungan | Rujukan gambar atau uji |
| :---: | ----- | ----- | ----- | ----- |
| T01 | Pengantar aljabar linear: matriks, vektor, transformasi linear, operasi matriks, dan SPL dua variabel | … | … | … |
| T02 | Determinan matriks melalui dua metode dan aturan Cramer | … | … | … |
| T03 | Invers matriks dengan eliminasi Gauss-Jordan | … | … | … |
| T04 | SPL non-homogen dan tiga tipe solusinya | … | … | … |
| T05 | SPL homogen: solusi trivial dan non-trivial | … | … | … |
| T06 | Studi kasus dan pola persoalan matriks | … | … | … |
| T07 | Vektor dan operasi dasarnya: scaling, proyeksi, hasil kali dalam, hasil kali silang | … | … | … |
| T09 | Kombinasi linear dan ruang vektor | … | … | … |
| T10 | Subruang vektor | … | … | … |
| T11 | Basis, dimensi, bebas linear, rank dan nulitas | … | … | … |
| T12 | Ruang hasil kali dalam dan proses Gram-Schmidt | … | … | … |
| T13 | Transformasi linear pada vektor dan matriks | … | … | … |
| T14 | Nilai eigen, vektor eigen, dan ruang eigen | … | … | … |

## **4.2 Analisis Matriks, Determinan, Invers, dan SPL**

*\[Analisis topik T01 sampai T06. Sertakan determinan dengan dua metode, syarat adanya invers, grafik tiga tipe solusi SPL non-homogen, dan ciri solusi trivial serta non-trivial.\]*

**1\. Situasi dan prediksi.** *\[Apa yang dipilih pemain? Apa hasil yang diperkirakan?\]*

Gambar 4.2 Keadaan sebelum aksi

**2\. Data dan perhitungan manual.** *\[Tulis nilai masukan, persamaan, langkah antara, dan hasil akhir. Tunjukkan dimensi matriks dan satuannya.\]*

**3\. Hasil implementasi.** *\[Cantumkan fungsi yang dipanggil, nilai keluaran sebelum pembulatan, dan bukti basis data jika progres berubah.\]*

Gambar 4.2 Keadaan sesudah aksi

**4\. Perbandingan.** *\[Isi tabel berikut. Gunakan nilai mutlak untuk selisih skalar, norma untuk vektor, atau kecocokan kategori untuk keputusan logis.\]*

Tabel 4.2 Perbandingan hasil manual dengan hasil program

| ID uji | Masukan | Hasil manual | Hasil program | Selisih atau kecocokan | Kriteria lulus | Status |
| :---: | ----- | ----- | ----- | ----- | ----- | ----- |
| Normal | … | … | … | … | … | … |
| Batas | … | … | … | … | … | … |

**5\. Interpretasi.** *\[Mengapa hasil tersebut muncul? Bagaimana pengaruhnya terhadap keputusan pemain? Jelaskan penyebab perbedaan dan perbaikan jika ada.\]*

## **4.3 Analisis Vektor dan Transformasi Linear**

*\[Analisis topik T07 dan T13. Sertakan proyeksi vektor, hasil kali dalam, hasil kali silang, serta pemeriksaan sifat linearitas pada vektor dan matriks.\]*

**1\. Situasi dan prediksi.** *\[Apa yang dipilih pemain? Apa hasil yang diperkirakan?\]*

Gambar 4.3 Keadaan sebelum aksi

**2\. Data dan perhitungan manual.** *\[Tulis nilai masukan, persamaan, langkah antara, dan hasil akhir. Tunjukkan dimensi matriks dan satuannya.\]*

**3\. Hasil implementasi.** *\[Cantumkan fungsi yang dipanggil, nilai keluaran sebelum pembulatan, dan bukti basis data jika progres berubah.\]*

Gambar 4.3 Keadaan sesudah aksi

**4\. Perbandingan.** *\[Isi tabel berikut. Gunakan nilai mutlak untuk selisih skalar, norma untuk vektor, atau kecocokan kategori untuk keputusan logis.\]*

Tabel 4.3 Perbandingan hasil manual dengan hasil program

| ID uji | Masukan | Hasil manual | Hasil program | Selisih atau kecocokan | Kriteria lulus | Status |
| :---: | ----- | ----- | ----- | ----- | ----- | ----- |
| Normal | … | … | … | … | … | … |
| Batas | … | … | … | … | … | … |

**5\. Interpretasi.** *\[Mengapa hasil tersebut muncul? Bagaimana pengaruhnya terhadap keputusan pemain? Jelaskan penyebab perbedaan dan perbaikan jika ada.\]*

## **4.4 Analisis Ruang Vektor, Subruang, dan Basis**

*\[Analisis topik T09 sampai T12. Sertakan bukti kombinasi linear, uji kriteria subruang, uji bebas linear, hubungan rank dan nulitas, serta langkah Gram-Schmidt dan pemeriksaan QᵀQ ≈ I.\]*

**1\. Situasi dan prediksi.** *\[Apa yang dipilih pemain? Apa hasil yang diperkirakan?\]*

Gambar 4.4 Keadaan sebelum aksi

**2\. Data dan perhitungan manual.** *\[Tulis nilai masukan, persamaan, langkah antara, dan hasil akhir. Tunjukkan dimensi matriks dan satuannya.\]*

**3\. Hasil implementasi.** *\[Cantumkan fungsi yang dipanggil, nilai keluaran sebelum pembulatan, dan bukti basis data jika progres berubah.\]*

Gambar 4.4 Keadaan sesudah aksi

**4\. Perbandingan.** *\[Isi tabel berikut. Gunakan nilai mutlak untuk selisih skalar, norma untuk vektor, atau kecocokan kategori untuk keputusan logis.\]*

Tabel 4.4 Perbandingan hasil manual dengan hasil program

| ID uji | Masukan | Hasil manual | Hasil program | Selisih atau kecocokan | Kriteria lulus | Status |
| :---: | ----- | ----- | ----- | ----- | ----- | ----- |
| Normal | … | … | … | … | … | … |
| Batas | … | … | … | … | … | … |

**5\. Interpretasi.** *\[Mengapa hasil tersebut muncul? Bagaimana pengaruhnya terhadap keputusan pemain? Jelaskan penyebab perbedaan dan perbaikan jika ada.\]*

## **4.5 Analisis Nilai Eigen, Vektor Eigen, dan Ruang Eigen**

*\[Analisis topik T14. Sertakan persamaan karakteristik, basis ruang eigen, dan residu ‖Av − λv‖.\]*

**1\. Situasi dan prediksi.** *\[Apa yang dipilih pemain? Apa hasil yang diperkirakan?\]*

Gambar 4.5 Keadaan sebelum aksi

**2\. Data dan perhitungan manual.** *\[Tulis nilai masukan, persamaan, langkah antara, dan hasil akhir. Tunjukkan dimensi matriks dan satuannya.\]*

**3\. Hasil implementasi.** *\[Cantumkan fungsi yang dipanggil, nilai keluaran sebelum pembulatan, dan bukti basis data jika progres berubah.\]*

Gambar 4.5 Keadaan sesudah aksi

**4\. Perbandingan.** *\[Isi tabel berikut. Gunakan nilai mutlak untuk selisih skalar, norma untuk vektor, atau kecocokan kategori untuk keputusan logis.\]*

Tabel 4.5 Perbandingan hasil manual dengan hasil program

| ID uji | Masukan | Hasil manual | Hasil program | Selisih atau kecocokan | Kriteria lulus | Status |
| :---: | ----- | ----- | ----- | ----- | ----- | ----- |
| Normal | … | … | … | … | … | … |
| Batas | … | … | … | … | … | … |

**5\. Interpretasi.** *\[Mengapa hasil tersebut muncul? Bagaimana pengaruhnya terhadap keputusan pemain? Jelaskan penyebab perbedaan dan perbaikan jika ada.\]*

## **4.6 Analisis Evaluasi Tengah Semester**

*\[Analisis topik T08. Tunjukkan bagaimana materi sebelum UTS dipakai dalam satu situasi gabungan dan apa yang dilakukan pemain untuk menyelesaikannya.\]*

**1\. Situasi dan prediksi.** *\[Apa yang dipilih pemain? Apa hasil yang diperkirakan?\]*

Gambar 4.6 Keadaan sebelum aksi

**2\. Data dan perhitungan manual.** *\[Tulis nilai masukan, persamaan, langkah antara, dan hasil akhir. Tunjukkan dimensi matriks dan satuannya.\]*

**3\. Hasil implementasi.** *\[Cantumkan fungsi yang dipanggil, nilai keluaran sebelum pembulatan, dan bukti basis data jika progres berubah.\]*

Gambar 4.6 Keadaan sesudah aksi

**4\. Perbandingan.** *\[Isi tabel berikut. Gunakan nilai mutlak untuk selisih skalar, norma untuk vektor, atau kecocokan kategori untuk keputusan logis.\]*

Tabel 4.6 Perbandingan hasil manual dengan hasil program

| ID uji | Masukan | Hasil manual | Hasil program | Selisih atau kecocokan | Kriteria lulus | Status |
| :---: | ----- | ----- | ----- | ----- | ----- | ----- |
| Normal | … | … | … | … | … | … |
| Batas | … | … | … | … | … | … |

**5\. Interpretasi.** *\[Mengapa hasil tersebut muncul? Bagaimana pengaruhnya terhadap keputusan pemain? Jelaskan penyebab perbedaan dan perbaikan jika ada.\]*

## **4.7 Eksperimen Perubahan Parameter**

*\[Nyatakan hipotesis. Ubah satu parameter, pertahankan kondisi lain, lalu ulangi pengujian. Untuk data acak, laporkan jumlah percobaan dan cara mengendalikan keacakan.\]*

Tabel 4-8 Hasil eksperimen perubahan parameter

| Parameter | Nilai awal | Nilai baru | Variabel yang dikendalikan | Prediksi | Hasil terukur | Dampak pada pemain |
| :---: | ----- | ----- | ----- | ----- | ----- | ----- |
| … | … | … | … | … | … | … |
| … | … | … | … | … | … | … |

## **4.8 Pengujian Permainan dan Penyimpanan**

*\[Catat urutan bermain dari awal sampai permainan selesai. Tunjukkan satu percobaan gagal, cara memulihkan permainan, serta perbandingan progres sebelum keluar dan setelah dimuat kembali.\]*

# **Bab 5\. Kesimpulan dan Saran**

*\[Jawab rumusan masalah dengan merujuk nomor tabel atau gambar. Nyatakan materi aljabar linear yang berhasil diterapkan, keterbatasan model, dan satu perbaikan yang dapat diuji.\]*

# **Daftar Pustaka**

*\[Cantumkan sumber yang benar-benar digunakan, minimal satu buku aljabar linear, dokumentasi perangkat lunak, dan sumber aset.\]*

Anton, H., dan Rorres, C. *Elementary Linear Algebra: Applications Version*. Edisi ke-11. \[Kota penerbit: Penerbit, tahun\].  
\[Sumber kedua\]  
\[Sumber ketiga\]

# **Lampiran**

## **Lampiran A. Petunjuk Menjalankan Program**

*\[Tuliskan perangkat lunak dan versinya, langkah menjalankan program, serta contoh akun atau cara memuat progres.\]*

## **Lampiran B. Keluaran Uji dan Bukti Basis Data**

*\[Tempel keluaran uji program dan bukti tabel basis data. Samarkan kata sandi dan data pribadi.\]*

## **Lampiran C. Daftar Aset dan Lisensi**

*\[Daftarkan aset yang dibuat sendiri dan aset pihak ketiga beserta lisensinya.\]*

## **Lampiran D. Pembagian Kontribusi**

Tabel D-1 Pembagian kontribusi anggota

| No. | Nama | NIM | Kontribusi |
| :---: | ----- | ----- | ----- |
| 01 | … | … | … |
| 02 | … | … | … |
| 03 | … | … | … |
| 04 | … | … | … |
| 05 | … | … | … |

[image1]: <data:image/png;base64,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>