// Data statistik Indonesia — angka dibulatkan dari publikasi resmi.
// Sumber utama: Badan Pusat Statistik (BPS) dan Bank Dunia.
// Setiap angka di halaman selalu disertai sumber dan tahunnya.
export const NATIONAL = {
  populationMillions: 281.6, // Proyeksi Penduduk 2024, BPS
  populationYear: 2024,
  gdpTrillionRp: 22139, // PDB atas dasar harga berlaku 2024, BPS
  gdpTrillionUsd: 1.4, // Bank Dunia, 2024
  gdpPerCapitaUsd: 4960, // Bank Dunia, 2024 (dibulatkan)
  growthPct: 5.03, // Pertumbuhan ekonomi 2024 (y-on-y), BPS
  inflationPct: 1.57, // Inflasi 2024 (y-on-y, Desember), BPS
  unemploymentPct: 4.76, // TPT Februari 2025, BPS
  povertyPct: 8.47, // Tingkat kemiskinan Maret 2025, BPS
  lifeExpectancy: 74.15, // Angka Harapan Hidup 2024, BPS
  hdi: 75.02, // Indeks Pembangunan Manusia 2024, BPS
  gini: 0.375, // Rasio Gini Maret 2025, BPS
};

// Tren penduduk (juta jiwa): Sensus Penduduk 2020 (BPS) dan Proyeksi 2024 (BPS).
// Kedua angka ini sudah dipakai di situs ini (lihat halaman Tentang dan NATIONAL).
export const POP_TREND = [
  { year: 2020, value: 270.2 },
  { year: 2024, value: 281.6 },
];

// Pertumbuhan ekonomi (% y-on-y), BPS.
export const GROWTH = [
  { year: 2019, value: 5.02 },
  { year: 2020, value: -2.07 },
  { year: 2021, value: 3.7 },
  { year: 2022, value: 5.31 },
  { year: 2023, value: 5.05 },
  { year: 2024, value: 5.03 },
];

// Inflasi (% y-on-y, Desember), BPS.
export const INFLATION = [
  { year: 2019, value: 2.72 },
  { year: 2020, value: 1.68 },
  { year: 2021, value: 1.87 },
  { year: 2022, value: 5.51 },
  { year: 2023, value: 2.61 },
  { year: 2024, value: 1.57 },
];

// Tingkat kemiskinan (% penduduk, Maret tiap tahun), BPS.
export const POVERTY = [
  { year: 2019, value: 9.22 },
  { year: 2020, value: 9.78 },
  { year: 2021, value: 10.14 },
  { year: 2022, value: 9.54 },
  { year: 2023, value: 9.36 },
  { year: 2024, value: 9.03 },
  { year: 2025, value: 8.47 },
];

// Tingkat Pengangguran Terbuka (% angkatan kerja), BPS.
// 2019-2024: Agustus; 2025: Februari.
export const UNEMPLOYMENT = [
  { year: 2019, value: 5.28 },
  { year: 2020, value: 7.07 },
  { year: 2021, value: 6.49 },
  { year: 2022, value: 5.86 },
  { year: 2023, value: 5.45 },
  { year: 2024, value: 4.91 },
  { year: 2025, value: 4.76 },
];

// Pangsa PDB menurut lapangan usaha (%, 2024), BPS. "Lainnya" menggabungkan
// seluruh lapangan usaha di luar lima terbesar.
export const SECTORS = [
  { name: 'Industri pengolahan', value: 18.7 },
  { name: 'Perdagangan', value: 13.0 },
  { name: 'Pertanian, kehutanan, perikanan', value: 12.7 },
  { name: 'Konstruksi', value: 10.4 },
  { name: 'Pertambangan dan penggalian', value: 9.0 },
  { name: 'Lapangan usaha lainnya', value: 36.2 },
];

// Penduduk per provinsi (juta jiwa, proyeksi BPS 2024, dibulatkan ke 0,1 juta)
// dan kepadatan penduduk (jiwa/km2, dihitung dari luas wilayah, dibulatkan).
// Pulau mengikuti pembagian: Jawa, Sumatra, Kalimantan, Sulawesi,
// Bali & Nusa Tenggara, Maluku, Papua.
export const PROVINCES = [
  { name: 'Jawa Barat', island: 'Jawa', pop: 50.4, density: 1424 },
  { name: 'Jawa Timur', island: 'Jawa', pop: 41.8, density: 874 },
  { name: 'Jawa Tengah', island: 'Jawa', pop: 37.9, density: 1155 },
  { name: 'Sumatera Utara', island: 'Sumatra', pop: 16.0, density: 220 },
  { name: 'Banten', island: 'Jawa', pop: 12.4, density: 1278 },
  { name: 'DKI Jakarta', island: 'Jawa', pop: 10.6, density: 16060 },
  { name: 'Sulawesi Selatan', island: 'Sulawesi', pop: 9.5, density: 203 },
  { name: 'Lampung', island: 'Sumatra', pop: 9.4, density: 272 },
  { name: 'Sumatera Selatan', island: 'Sumatra', pop: 9.0, density: 98 },
  { name: 'Riau', island: 'Sumatra', pop: 6.9, density: 79 },
  { name: 'Kalimantan Barat', island: 'Kalimantan', pop: 5.8, density: 39 },
  { name: 'Sumatera Barat', island: 'Sumatra', pop: 5.8, density: 138 },
  { name: 'Nusa Tenggara Timur', island: 'Bali & Nusa Tenggara', pop: 5.7, density: 119 },
  { name: 'Aceh', island: 'Sumatra', pop: 5.6, density: 97 },
  { name: 'Nusa Tenggara Barat', island: 'Bali & Nusa Tenggara', pop: 5.6, density: 301 },
  { name: 'Kalimantan Selatan', island: 'Kalimantan', pop: 4.4, density: 114 },
  { name: 'Bali', island: 'Bali & Nusa Tenggara', pop: 4.4, density: 759 },
  { name: 'Kalimantan Timur', island: 'Kalimantan', pop: 4.0, density: 31 },
  { name: 'DI Yogyakarta', island: 'Jawa', pop: 3.8, density: 1226 },
  { name: 'Jambi', island: 'Sumatra', pop: 3.7, density: 74 },
  { name: 'Sulawesi Tengah', island: 'Sulawesi', pop: 3.1, density: 50 },
  { name: 'Sulawesi Utara', island: 'Sulawesi', pop: 2.8, density: 201 },
  { name: 'Kalimantan Tengah', island: 'Kalimantan', pop: 2.8, density: 18 },
  { name: 'Sulawesi Tenggara', island: 'Sulawesi', pop: 2.8, density: 73 },
  { name: 'Kepulauan Riau', island: 'Sumatra', pop: 2.3, density: 281 },
  { name: 'Bengkulu', island: 'Sumatra', pop: 2.1, density: 106 },
  { name: 'Maluku', island: 'Maluku', pop: 2.0, density: 43 },
  { name: 'Sulawesi Barat', island: 'Sulawesi', pop: 1.6, density: 95 },
  { name: 'Kepulauan Bangka Belitung', island: 'Sumatra', pop: 1.5, density: 92 },
  { name: 'Papua Pegunungan', island: 'Papua', pop: 1.5, density: 29 },
  { name: 'Maluku Utara', island: 'Maluku', pop: 1.4, density: 44 },
  { name: 'Papua Tengah', island: 'Papua', pop: 1.4, density: 23 },
  { name: 'Gorontalo', island: 'Sulawesi', pop: 1.3, density: 107 },
  { name: 'Papua Barat', island: 'Papua', pop: 1.2, density: 19 },
  { name: 'Papua', island: 'Papua', pop: 1.2, density: 15 },
  { name: 'Kalimantan Utara', island: 'Kalimantan', pop: 0.7, density: 11 },
  { name: 'Papua Barat Daya', island: 'Papua', pop: 0.6, density: 16 },
  { name: 'Papua Selatan', island: 'Papua', pop: 0.6, density: 5 },
];

export const ISLANDS = [
  'Semua',
  'Jawa',
  'Sumatra',
  'Kalimantan',
  'Sulawesi',
  'Bali & Nusa Tenggara',
  'Maluku',
  'Papua',
];
