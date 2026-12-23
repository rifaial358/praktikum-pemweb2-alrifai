// ===== DATA: pengaturan, data contoh, dan penyimpanan =====

// PIN contoh. Ini simulasi, bukan pengaman sungguhan.
const PENGGUNA = [
  { nama: "Rifai", pin: "123456", peran: "Admin" },
  { nama: "Petugas lopon", pin: "222222", peran: "Petugas" }
];
const MODAL_AWAL = 10000000; // uang kas saat mulai mencatat (contoh)
const BARANG = [
  { nama: "Pasir", harga: 500000, satuan: "rit" },
  { nama: "Kerikil", harga: 650000, satuan: "rit" }
];
const KATEGORI = ["Solar", "Gaji pekerja", "Servis alat", "Makan", "Pajak & izin", "Gaji keluarga", "Ambil pribadi", "Lainnya"];
const KUNCI = "kasMelcaDummy"; // nama tempat simpan di browser

// Tanggal ditulis seperti 2026-12-23, bulan seperti 2026-12
const dua = (n) => String(n).padStart(2, "0");
const keTanggal = (d) => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
const hariIni = () => keTanggal(new Date());

function geserHari(tanggal, n) {
  const d = new Date(tanggal + "T00:00");
  d.setDate(d.getDate() + n);
  return keTanggal(d);
}

// Mengambil daftar bulan terakhir, dari yang paling lama
function bulanTerakhir(jumlah) {
  const kini = new Date();
  const hasil = [];
  for (let i = jumlah - 1; i >= 0; i--) {
    hasil.push(keTanggal(new Date(kini.getFullYear(), kini.getMonth() - i, 1)).slice(0, 7));
  }
  return hasil;
}

// Nomor nota: J = jual, K = uang keluar, B = bayar utang
function nomorBaru(daftar, jenis) {
  const awal = { "Jual": "J", "Keluar": "K", "Bayar utang": "B" }[jenis];
  return `${awal}-${String(daftar.filter((t) => t.jenis === jenis).length + 1).padStart(4, "0")}`;
}

// Membuat data dummy untuk 6 bulan terakhir, ditambah kemarin dan hari ini
function dataContoh() {
  const ritPasir = [14, 17, 12, 19, 21, 16];
  const ritKerikil = [6, 5, 8, 7, 9, 8];
  const servis = [900000, 0, 2400000, 500000, 0, 1200000];
  const mentah = [];
  const tambah = (tanggal, jam, isi) => {
    if (tanggal <= hariIni()) mentah.push({ tanggal, jam, nama: "", plat: "", catatan: "", foto: "", petugas: "Rifai", batal: false, ...isi });
  };
  const jual = (tanggal, jam, item, jumlah, bayar, nama, plat) => {
    const { harga, satuan } = BARANG.find((b) => b.nama === item);
    tambah(tanggal, jam, { jenis: "Jual", item, jumlah, satuan, harga, total: jumlah * harga, bayar, nama, plat });
  };
  const keluar = (tanggal, jam, item, total, catatan = "") => {
    if (total) tambah(tanggal, jam, { jenis: "Keluar", item, total, bayar: "Tunai", catatan });
  };

  bulanTerakhir(6).forEach((bulan, i) => {
    jual(`${bulan}-03`, "08:15", "Pasir", ritPasir[i] - 3, "Tunai", "Toko Maju", "");
    keluar(`${bulan}-05`, "09:00", "Solar", 2200000 + i * 150000, "Excavator");
    jual(`${bulan}-08`, "10:20", "Kerikil", ritKerikil[i], "Transfer", "Pak Joko", "BH 8456 XX");
    keluar(`${bulan}-10`, "16:30", "Gaji pekerja", 4500000);
    jual(`${bulan}-12`, "13:05", "Pasir", 3, "Utang", "Pak Budi", "BH 8123 XX");
    keluar(`${bulan}-14`, "11:40", "Servis alat", servis[i]);
    keluar(`${bulan}-16`, "15:10", "Ambil pribadi", 1500000);
    tambah(`${bulan}-20`, "14:00", { jenis: "Bayar utang", item: "Bayar utang", total: 1000000, bayar: "Tunai", nama: "Pak Budi" });
  });
  const kemarin = geserHari(hariIni(), -1);
  jual(kemarin, "08:40", "Pasir", 1, "Tunai", "", "BH 8789 XX");
  keluar(kemarin, "12:10", "Makan", 120000);
  jual(hariIni(), "07:50", "Kerikil", 1, "Tunai", "Toko Maju", "");
  keluar(hariIni(), "08:30", "Solar", 350000, "Excavator");
  jual(hariIni(), "09:10", "Pasir", 2, "Transfer", "Pak Joko", "BH 8456 XX");

  mentah.sort((a, b) => (a.tanggal + a.jam).localeCompare(b.tanggal + b.jam));
  const hasil = [];
  mentah.forEach((t, i) => hasil.push({ id: `contoh-${i}`, no: nomorBaru(hasil, t.jenis), ...t }));
  return hasil;
}

// Membaca data dari browser. Kalau belum ada, pakai data contoh.
function bacaData() {
  try {
    const isi = JSON.parse(localStorage.getItem(KUNCI));
    if (Array.isArray(isi)) return isi;
  } catch (e) { /* penyimpanan tidak bisa dibaca */ }
  return dataContoh();
}

function simpanData() {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}

let data = bacaData();
