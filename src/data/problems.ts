export type Difficulty = 'Mudah' | 'Sedang' | 'Sulit';

export type TestCaseCategory =
  | 'Uji Kasus Umum'
  | 'Uji Nilai Batas / Edge Case'
  | 'Uji Nilai Ekstrem / Skala Besar';

export interface TestCase {
  id: number;
  isPublic: boolean;
  category: TestCaseCategory;
  input: string;
  expectedOutput: string;
  description: string;
}

export interface ProblemMateri {
  ringkasan: string[];
  contohKode: string;
  tipsPemula: string[];
}

export interface ProblemHints {
  tahap1: string; // Konsep Logika
  tahap2: string; // Struktur Sintaks
  tahap3: string; // Contoh Alur Input/Output
}

export interface Problem {
  id: string;
  number: string;
  title: string;
  topic: string;
  difficulty: Difficulty;
  summary: string;
  description: string;
  materi: ProblemMateri;
  hints: ProblemHints;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  starterCode: string;
  referenceSolution: string;
  testCases: TestCase[];
}

export function getPublicTestCases(problem: Problem): TestCase[] {
  return problem.testCases.filter((tc) => tc.isPublic);
}

export function getHiddenTestCases(problem: Problem): TestCase[] {
  return problem.testCases.filter((tc) => !tc.isPublic);
}

export const PROBLEMS: Problem[] = [
  {
    id: 'modul-01',
    number: '01',
    title: 'Variabel & Operator Dasar',
    topic: 'Kalkulator Total Belanja Kantin',
    difficulty: 'Mudah',
    summary:
      'Membaca harga satuan dan jumlah barang menggunakan input(), lalu menghitung total pembayaran menggunakan operator perkalian (*).',
    description:
      'Kantin Universitas Teuku Umar memerlukan program kasir sederhana untuk menghitung total belanja mahasiswa. Buatlah program Python yang membaca harga satuan barang (baris pertama) dan jumlah barang yang dibeli (baris kedua), kemudian cetak total harga yang harus dibayar (harga * jumlah).',
    materi: {
      ringkasan: [
        'Variabel digunakan untuk menyimpan data, seperti harga satuan dan jumlah barang.',
        'int(input()) digunakan untuk membaca masukan bilangan bulat dari pengguna per baris.',
        'Operator perkalian (*) digunakan untuk menghitung total biaya (harga dikali jumlah barang).',
      ],
      contohKode: `# Contoh analogi: Menghitung total harga tiket bioskop
harga_tiket = int(input())   # Membaca harga satu tiket
jumlah_tiket = int(input())  # Membaca banyaknya tiket yang dibeli

# Hitung total biaya dengan operator perkalian (*)
total_bayar = harga_tiket * jumlah_tiket

# Cetak total harga
print(total_bayar)`,
      tipsPemula: [
        'Fungsi input() membaca data per baris: input() pertama otomatis membaca harga satuan, dan input() kedua otomatis membaca jumlah barang.',
        'Di sistem auto-grader, input() dibaca otomatis dari sistem tanpa perlu menulis teks di dalam kurung seperti input("Masukkan harga: "). Jika ditulis, teks prompt tersebut akan tercampur dengan output program.',
      ],
    },
    hints: {
      tahap1:
        'Pikirkan alur kasir di kantin: Anda mengetahui harga 1 barang dan banyaknya barang yang dibeli. Total yang harus dibayarkan adalah hasil operasi perkalian antara harga satuan dan jumlah barang.',
      tahap2:
        'Gunakan operator perkalian (*) dalam Python. Kalikan variabel harga dengan variabel jumlah, lalu simpan hasilnya ke dalam variabel total (misalnya: total = harga * jumlah).',
      tahap3:
        'Kedua nilai sudah dibaca oleh sistem dengan harga = int(input()) dan jumlah = int(input()). Anda cukup melengkapi baris perhitungan total = harga * jumlah tepat sebelum perintah print(total).',
    },
    inputFormat: 'Dua baris input: baris pertama berisi bilangan bulat harga satuan barang, dan baris kedua berisi bilangan bulat jumlah barang.',
    outputFormat: 'Satu baris berisi bilangan bulat total harga yang harus dibayar.',
    constraints: ['0 <= harga <= 1000000', '0 <= jumlah <= 1000'],
    starterCode: `# Modul 01: Kalkulator Total Belanja Kantin
harga = int(input())
jumlah = int(input())

# TODO: Hitung total belanja (harga dikalikan dengan jumlah)
total = 0

print(total)`,
    referenceSolution: `harga = int(input())
jumlah = int(input())
total = harga * jumlah
print(total)`,
    testCases: [
      {
        id: 1,
        isPublic: true,
        category: 'Uji Kasus Umum',
        input: '5000\n3',
        expectedOutput: '15000',
        description: 'Sampel pembelian 3 item dengan harga satuan 5.000',
      },
      {
        id: 2,
        isPublic: true,
        category: 'Uji Kasus Umum',
        input: '10000\n1',
        expectedOutput: '10000',
        description: 'Sampel pembelian tunggal 1 item seharga 10.000',
      },
      {
        id: 3,
        isPublic: false,
        category: 'Uji Kasus Umum',
        input: '12000\n2',
        expectedOutput: '24000',
        description: 'Evaluasi perkalian pada variasi harga dan kuantitas berbeda',
      },
      {
        id: 4,
        isPublic: false,
        category: 'Uji Nilai Batas / Edge Case',
        input: '0\n5',
        expectedOutput: '0',
        description: 'Evaluasi kondisi batas jika harga barang bernilai nol',
      },
      {
        id: 5,
        isPublic: false,
        category: 'Uji Nilai Batas / Edge Case',
        input: '25000\n0',
        expectedOutput: '0',
        description: 'Evaluasi kondisi batas jika kuantitas belanja bernilai nol',
      },
      {
        id: 6,
        isPublic: false,
        category: 'Uji Nilai Ekstrem / Skala Besar',
        input: '150000\n200',
        expectedOutput: '30000000',
        description: 'Evaluasi perhitungan perkalian dengan nominal harga dan kuantitas besar',
      },
    ],
  },
  {
    id: 'modul-02',
    number: '02',
    title: 'Percabangan Logika (If-Elif-Else)',
    topic: 'Penentu Status Kelulusan Praktikum',
    difficulty: 'Mudah',
    summary:
      'Menerapkan struktur percabangan if-elif-else untuk menentukan status kelulusan praktikum berdasarkan rentang nilai mahasiswa.',
    description:
      'Laboratorium Komputer UTU ingin menentukan status kelulusan mahasiswa pada praktikum pemrograman. Program membaca satu bilangan bulat nilai (0–100). Jika nilai >= 70 cetak LULUS, jika nilai >= 50 cetak REMEDIAL, dan jika nilai < 50 cetak TIDAK LULUS.',
    materi: {
      ringkasan: [
        'Percabangan if-elif-else mengevaluasi kondisi secara berurutan dari atas ke bawah.',
        'Kondisi pertama yang bernilai True akan dijalankan, lalu sisa kondisi lainnya diabaikan.',
        'Gunakan operator perbandingan >= untuk memeriksa batas nilai kelulusan.',
      ],
      contohKode: `# Contoh analogi: Menentukan kategori usia tiket wahana
usia = int(input())

if usia >= 17:
    print("DEWASA")
elif usia >= 12:
    print("REMAJA")
else:
    print("ANAK-ANAK")`,
      tipsPemula: [
        'Perhatikan urutan kondisi: periksa nilai >= 70 terlebih dahulu sebelum nilai >= 50 agar nilai tinggi tidak keliru masuk ke status remedial.',
        'Perhatikan penulisan teks output: gunakan huruf kapital persis sesuai instruksi soal (LULUS, REMEDIAL, TIDAK LULUS).',
      ],
    },
    hints: {
      tahap1:
        'Gunakan pengujian bertingkat dari nilai terbesar ke terkecil: periksa terlebih dahulu apakah nilai memenuhi syarat lulus (>= 70). Jika tidak, periksa apakah memenuhi batas remedial (>= 50). Jika kedua syarat tersebut tidak terpenuhi, otomatis mahasiswa tidak lulus.',
      tahap2:
        'Gunakan kata kunci if, elif, dan else. Susun percabangan: if nilai >= 70:, lalu elif nilai >= 50:, dan diakhiri dengan else:. Jangan lupa tanda titik dua (:) di setiap akhir baris kondisi serta indentasi 4 spasi.',
      tahap3:
        'Di dalam blok elif nilai >= 50:, cetak string "REMEDIAL". Pastikan teks dicetak menggunakan huruf kapital persis sesuai instruksi: "LULUS", "REMEDIAL", atau "TIDAK LULUS".',
    },
    inputFormat: 'Satu baris berisi sebuah bilangan bulat yang menyatakan nilai praktikum mahasiswa.',
    outputFormat: 'Satu baris berisi teks status: LULUS, REMEDIAL, atau TIDAK LULUS.',
    constraints: ['0 <= nilai <= 100'],
    starterCode: `# Modul 02: Penentu Status Kelulusan Praktikum
nilai = int(input())

# TODO: Lengkapi struktur if-elif-else di bawah ini:
# - Jika nilai >= 70: cetak LULUS
# - Jika nilai >= 50: cetak REMEDIAL
# - Selain itu: cetak TIDAK LULUS

if nilai >= 70:
    print("LULUS")
# TODO: Tambahkan elif di sini untuk nilai >= 50
else:
    print("TIDAK LULUS")`,
    referenceSolution: `nilai = int(input())
if nilai >= 70:
    print("LULUS")
elif nilai >= 50:
    print("REMEDIAL")
else:
    print("TIDAK LULUS")`,
    testCases: [
      {
        id: 1,
        isPublic: true,
        category: 'Uji Kasus Umum',
        input: '85',
        expectedOutput: 'LULUS',
        description: 'Sampel nilai reguler tinggi di atas ambang batas (>= 70)',
      },
      {
        id: 2,
        isPublic: true,
        category: 'Uji Kasus Umum',
        input: '60',
        expectedOutput: 'REMEDIAL',
        description: 'Sampel nilai tengah pada rentang batas remedial (50 - 69)',
      },
      {
        id: 3,
        isPublic: false,
        category: 'Uji Nilai Batas / Edge Case',
        input: '70',
        expectedOutput: 'LULUS',
        description: 'Periksa ketepatan operator batas kritis kelulusan (>= 70 inklusif)',
      },
      {
        id: 4,
        isPublic: false,
        category: 'Uji Nilai Batas / Edge Case',
        input: '69',
        expectedOutput: 'REMEDIAL',
        description: 'Periksa kondisi batas tepat satu angka di bawah ambang batas kelulusan',
      },
      {
        id: 5,
        isPublic: false,
        category: 'Uji Nilai Batas / Edge Case',
        input: '50',
        expectedOutput: 'REMEDIAL',
        description: 'Periksa ketepatan operator batas kritis remedial (>= 50 inklusif)',
      },
      {
        id: 6,
        isPublic: false,
        category: 'Uji Nilai Batas / Edge Case',
        input: '49',
        expectedOutput: 'TIDAK LULUS',
        description: 'Periksa kondisi batas tepat satu angka di bawah ambang batas remedial',
      },
      {
        id: 7,
        isPublic: false,
        category: 'Uji Nilai Ekstrem / Skala Besar',
        input: '0',
        expectedOutput: 'TIDAK LULUS',
        description: 'Periksa penanganan batas nilai ekstrem minimum (0)',
      },
      {
        id: 8,
        isPublic: false,
        category: 'Uji Nilai Ekstrem / Skala Besar',
        input: '100',
        expectedOutput: 'LULUS',
        description: 'Periksa penanganan batas nilai ekstrem maksimum (100)',
      },
    ],
  },
  {
    id: 'modul-03',
    number: '03',
    title: 'Perulangan & Akumulasi (For/While)',
    topic: 'Total Penjumlahan Deret 1 sampai N',
    difficulty: 'Sedang',
    summary:
      'Menggunakan perulangan for range() dan variabel akumulator untuk menghitung penjumlahan beruntun dari 1 hingga n.',
    description:
      'Buatlah program Python yang membaca sebuah bilangan bulat positif n, lalu menghitung dan mencetak hasil penjumlahan seluruh bilangan bulat mulai dari 1 hingga n (1 + 2 + 3 + ... + n).',
    materi: {
      ringkasan: [
        'Perulangan for i in range(1, n + 1) berulang dari angka 1 hingga n secara inklusif.',
        'Variabel total = 0 disiapkan sebagai penampung (akumulator) sebelum loop dimulai.',
        'Perintah total += i (atau total = total + i) menambahkan nilai i ke akumulator pada setiap putaran perulangan.',
      ],
      contohKode: `# Contoh analogi: Menghitung total tabungan harian bertingkat dari hari 1 sampai n
n = int(input())
total_tabungan = 0  # Inisialisasi awal

for hari in range(1, n + 1):
    total_tabungan += hari  # Tambahkan nominal hari ini ke tabungan

print(total_tabungan)`,
      tipsPemula: [
        'Ingat bahwa fungsi range(1, n) berhenti di n - 1. Gunakan range(1, n + 1) agar bilangan n ikut dijumlahkan.',
        'Pastikan perintah print(total) berada di luar blok perulangan for (tidak diindentasi) agar hasil akhir dicetak sekali.',
      ],
    },
    hints: {
      tahap1:
        'Kita membutuhkan variabel penampung awal (akumulator) dengan nilai 0. Kemudian lakukan perulangan dari angka 1 hingga n, dan pada setiap putaran tambahkan angka tersebut ke dalam penampung.',
      tahap2:
        'Gunakan perulangan for dengan fungsi range(1, n + 1). Di dalam blok for, lakukan penambahan nilai dengan perintah total += i (atau total = total + i).',
      tahap3:
        'Ingat bahwa range(1, n) hanya berputar hingga n - 1, sehingga Anda wajib menulis range(1, n + 1). Pastikan baris print(total) tidak diindentasi (berada di luar loop for) agar hasil akhir dicetak sekali.',
    },
    inputFormat: 'Satu baris berisi sebuah bilangan bulat positif n.',
    outputFormat: 'Satu baris berisi bilangan bulat total penjumlahan dari 1 hingga n.',
    constraints: ['1 <= n <= 10000'],
    starterCode: `# Modul 03: Total Penjumlahan Deret 1 sampai N
n = int(input())
total = 0

# TODO: Gunakan perulangan for untuk menjumlahkan angka dari 1 sampai n
# Petunjuk: gunakan range(1, n + 1) dan tambahkan ke variabel total

print(total)`,
    referenceSolution: `n = int(input())
total = 0
for i in range(1, n + 1):
    total += i
print(total)`,
    testCases: [
      {
        id: 1,
        isPublic: true,
        category: 'Uji Kasus Umum',
        input: '4',
        expectedOutput: '10',
        description: 'Sampel deret kecil: 1 + 2 + 3 + 4 = 10',
      },
      {
        id: 2,
        isPublic: true,
        category: 'Uji Nilai Batas / Edge Case',
        input: '1',
        expectedOutput: '1',
        description: 'Sampel batas basis perulangan ketika N bernilai 1',
      },
      {
        id: 3,
        isPublic: false,
        category: 'Uji Kasus Umum',
        input: '7',
        expectedOutput: '28',
        description: 'Evaluasi akumulator perulangan untuk rentang bilangan ganjil',
      },
      {
        id: 4,
        isPublic: false,
        category: 'Uji Kasus Umum',
        input: '10',
        expectedOutput: '55',
        description: 'Evaluasi akumulator perulangan untuk rentang bilangan genap',
      },
      {
        id: 5,
        isPublic: false,
        category: 'Uji Nilai Batas / Edge Case',
        input: '2',
        expectedOutput: '3',
        description: 'Evaluasi batas minimal iterasi perulangan lebih dari satu langkah',
      },
      {
        id: 6,
        isPublic: false,
        category: 'Uji Nilai Ekstrem / Skala Besar',
        input: '100',
        expectedOutput: '5050',
        description: 'Evaluasi ketahanan akumulator pada rentang iterasi skala ratusan',
      },
    ],
  },
  {
    id: 'modul-04',
    number: '04',
    title: 'Fungsi Def & Pengolahan List',
    topic: 'Fungsi Menghitung Jumlah Mahasiswa Lulus',
    difficulty: 'Sulit',
    summary:
      'Mendefinisikan fungsi Python untuk menelusuri data di dalam list menggunakan loop for dan mengembalikan jumlah data yang memenuhi syarat.',
    description:
      'Dosen praktikum memerlukan fungsi pembantu untuk merekap hasil ujian kelas. Diberikan satu baris daftar nilai mahasiswa yang dipisahkan spasi. Lengkapilah fungsi hitung_lulus(daftar_nilai) agar menghitung dan mengembalikan (return) banyaknya mahasiswa yang memperoleh nilai >= 70.',
    materi: {
      ringkasan: [
        'Fungsi dibuat menggunakan sintaks def nama_fungsi(parameter): dan mengembalikan nilai dengan kata kunci return.',
        'List dapat ditelusuri per elemen menggunakan perulangan for nilai in daftar_nilai:.',
        'Gunakan variabel penghitung (counter) seperti jumlah = 0 yang bertambah satu (jumlah += 1) saat nilai >= 70.',
      ],
      contohKode: `# Contoh analogi: Fungsi untuk menghitung berapa banyak angka positif di dalam list
def hitung_positif(daftar_angka):
    jumlah = 0
    for x in daftar_angka:
        if x > 0:
            jumlah += 1
    return jumlah

# Input: sebaris angka dipisahkan spasi
data = list(map(int, input().split()))
hasil = hitung_positif(data)
print(hasil)`,
      tipsPemula: [
        'Fungsi harus mengembalikan nilai menggunakan return, bukan langsung mencetaknya dengan print di dalam fungsi.',
        'Pastikan syarat kelulusan menggunakan operator >= 70 (inklusif), bukan > 70 agar nilai tepat 70 tetap terhitung lulus.',
      ],
    },
    hints: {
      tahap1:
        'Di dalam fungsi hitung_lulus, siapkan variabel penghitung (counter) mula-mula 0. Periksa setiap nilai di dalam list satu per satu. Jika nilai tersebut 70 atau lebih, tambahkan counter sebanyak 1.',
      tahap2:
        'Gunakan perulangan for nilai in daftar_nilai:. Di dalamnya, tambahkan percabangan if nilai >= 70: lalu naikkan jumlah_lulus += 1. Di baris akhir fungsi, kembalikan nilai penghitung dengan kata kunci return jumlah_lulus.',
      tahap3:
        'Fungsi ini harus mengembalikan nilai dengan return jumlah_lulus, bukan print(). Pemanggilan dan pencetakan hasil sudah ditangani di luar fungsi oleh print(hitung_lulus(data)).',
    },
    inputFormat: 'Satu baris berisi sekumpulan bilangan bulat nilai mahasiswa yang dipisahkan oleh spasi.',
    outputFormat: 'Satu baris berisi sebuah bilangan bulat yang menyatakan jumlah mahasiswa yang lulus (nilai >= 70).',
    constraints: ['1 <= jumlah elemen <= 100', '0 <= setiap nilai <= 100'],
    starterCode: `# Modul 04: Fungsi Menghitung Jumlah Mahasiswa Lulus
def hitung_lulus(daftar_nilai):
    jumlah_lulus = 0
    # TODO: Telusuri setiap nilai di dalam daftar_nilai
    # Jika nilai >= 70, tambahkan 1 ke variabel jumlah_lulus

    return jumlah_lulus

# Bagian di bawah ini membaca input dan memanggil fungsi Anda
data = list(map(int, input().split()))
print(hitung_lulus(data))`,
    referenceSolution: `def hitung_lulus(daftar_nilai):
    jumlah_lulus = 0
    for nilai in daftar_nilai:
        if nilai >= 70:
            jumlah_lulus += 1
    return jumlah_lulus

data = list(map(int, input().split()))
print(hitung_lulus(data))`,
    testCases: [
      {
        id: 1,
        isPublic: true,
        category: 'Uji Kasus Umum',
        input: '60 75 80 50 90',
        expectedOutput: '3',
        description: 'Sampel daftar nilai variatif dengan kombinasi lulus dan tidak lulus',
      },
      {
        id: 2,
        isPublic: true,
        category: 'Uji Nilai Batas / Edge Case',
        input: '70',
        expectedOutput: '1',
        description: 'Sampel elemen tunggal tepat pada ambang batas kelulusan (70)',
      },
      {
        id: 3,
        isPublic: false,
        category: 'Uji Nilai Batas / Edge Case',
        input: '80 90 100',
        expectedOutput: '3',
        description: 'Periksa logika fungsi ketika seluruh elemen memenuhi kriteria kelulusan',
      },
      {
        id: 4,
        isPublic: false,
        category: 'Uji Nilai Batas / Edge Case',
        input: '40 55 69',
        expectedOutput: '0',
        description: 'Periksa logika fungsi ketika tidak ada satupun elemen yang memenuhi kriteria',
      },
      {
        id: 5,
        isPublic: false,
        category: 'Uji Nilai Batas / Edge Case',
        input: '69 70 71',
        expectedOutput: '2',
        description: 'Periksa ketelitian kondisi batas kritis perbatasan (69, 70, 71)',
      },
      {
        id: 6,
        isPublic: false,
        category: 'Uji Nilai Ekstrem / Skala Besar',
        input: '70 70 70 70 70 70',
        expectedOutput: '6',
        description: 'Periksa perhitungan ketika seluruh data berisi nilai ambang batas identik',
      },
      {
        id: 7,
        isPublic: false,
        category: 'Uji Nilai Ekstrem / Skala Besar',
        input: '10 20 30 75 40 85 50 95 60 100 65 70',
        expectedOutput: '5',
        description: 'Periksa keandalan iterasi list pada volume data mahasiswa yang lebih panjang',
      },
    ],
  },
];
