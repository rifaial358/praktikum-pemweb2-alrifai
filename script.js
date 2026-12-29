// ===== APLIKASI: tampilan dan tombol =====

const $ = (s) => document.querySelector(s);
const app = $("#app"), lapis = $("#lapis"), pesan = $("#pesan");

let layar = "pin";
let orang = null;        // siapa yang sedang masuk
let pinDiketik = "";
let pesanPin = "";
let tanggal = hariIni(); // tanggal yang sedang dibuka di beranda
let isian = null;        // catatan yang sedang diisi
let ketikan = null;      // papan angka yang sedang terbuka
let bulanLaporan = hariIni().slice(0, 7);
let bulanGrafik = bulanLaporan;

// ---------- Alat bantu ----------
const angka = (n) => n.toLocaleString("id-ID");
const rupiah = (n) => (n < 0 ? "-Rp" : "Rp") + angka(Math.abs(n));
const namaBulan = (b, gaya = "long") =>
  new Date(b + "-01T00:00").toLocaleDateString("id-ID", gaya === "short" ? { month: "short" } : { month: "long", year: "numeric" });
const namaTanggal = (t) => new Date(t + "T00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" });
// Mengamankan tulisan dari pengguna supaya tidak dibaca sebagai kode HTML
const aman = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const namaItem = (t) => (t.jenis === "Jual" ? `${t.item} ${angka(t.jumlah)} ${t.satuan}` : t.item);
const namaPembeli = () => [...new Set(sah().filter((t) => t.jenis !== "Keluar" && t.nama).map((t) => t.nama).reverse())];

let jamPesan;
function beriPesan(teks) {
  pesan.textContent = teks;
  pesan.hidden = false;
  clearTimeout(jamPesan);
  jamPesan = setTimeout(() => { pesan.hidden = true; }, 5000);
}

const truk = `<svg viewBox="0 0 220 112" aria-hidden="true">
  <path d="M22 40C40 16 62 22 76 12c18-8 34 6 48 12 10 4 16 10 20 16z" fill="#C79A55"/>
  <path d="M12 38h140l-8 44H28z" fill="#16282D"/>
  <path d="M46 46l4 28M78 46v28M110 46l-3 28" stroke="#3C545A" stroke-width="5"/>
  <path d="M156 34h30q5 0 8 5l14 23v24h-52z" fill="#fff" stroke="#16282D" stroke-width="5" stroke-linejoin="round"/>
  <path d="M168 44h16l10 17h-26z" fill="#9CC9CF" stroke="#16282D" stroke-width="3"/>
  <path d="M20 82h190v8H20z" fill="#16282D"/>
  ${[52, 84, 180].map((x) => `<circle cx="${x}" cy="92" r="16" fill="#16282D"/><circle cx="${x}" cy="92" r="6" fill="#E6ECEB"/>`).join("")}
</svg>`;
const centang = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#0A6B5C"/><path d="M13 25l8 8 15-17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// ---------- Bagian yang dipakai berulang ----------
const kepala = (judul, pakaiTanggal = true) => `<header class="kepala"><button data-aksi="kembali" aria-label="Kembali">‹</button>
  <div><h1>${judul}</h1>${pakaiTanggal && tanggal !== hariIni() ? `<span>Untuk tanggal ${namaTanggal(tanggal)}</span>` : ""}</div></header>`;
const tombolPilih = (aksinya, nilai, terpilih, tulisan = nilai) =>
  `<button data-aksi="${aksinya}" data-nilai="${aman(nilai)}" aria-pressed="${nilai === terpilih}">${aman(tulisan)}</button>`;
const tombolSimpan = `<button class="utama" data-aksi="simpan">Simpan</button>`;
const barisAngka = (nama, n, kelas = "") => `<tr class="${kelas}"><th scope="row">${aman(nama)}</th><td>${rupiah(n)}</td></tr>`;

function barisCatatan(t) {
  const utang = t.bayar === "Utang";
  const arah = t.jenis === "Keluar" ? "keluar" : utang ? "" : "masuk";
  const tanda = { keluar: "−", masuk: "+" }[arah] || "";
  const ket = [t.jam, t.nama, t.plat, t.catatan].filter(Boolean).join(", ");
  return `<button class="baris ${t.batal ? "batal" : ""}" data-aksi="rinci" data-nilai="${aman(t.id)}"><b>${aman(namaItem(t))}</b>
    <span class="uang angka ${arah}">${tanda}${rupiah(t.total)}</span><small>${aman(ket)}</small>
    <small>${t.batal ? "Batal" : utang ? "Belum dibayar" : t.bayar}</small></button>`;
}
function saranNama() {
  const dicari = isian.nama.trim().toLowerCase();
  return namaPembeli().filter((n) => n.toLowerCase().includes(dicari) && n.toLowerCase() !== dicari).slice(0, 8)
    .map((n) => `<button data-aksi="pilihNama" data-nilai="${aman(n)}">${aman(n)}</button>`).join("");
}

// ---------- Semua layar ----------
const tampilan = {
  pin: () => `<section class="pin">${truk}<h1>Kas Melca</h1>
    <div class="titik" role="img" aria-label="${pinDiketik.length} dari 6 angka terisi">${[0, 1, 2, 3, 4, 5].map((i) => `<i class="${i < pinDiketik.length ? "terisi" : ""}"></i>`).join("")}</div>
    <p>${pesanPin || "Masukkan PIN kamu"}</p>
    <div class="tombol">${["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "Hapus"].map((a) =>
      (a ? `<button data-aksi="ketikPin" data-nilai="${a}" ${a === "Hapus" ? 'style="font-size:20px"' : ""}>${a}</button>` : "<span></span>")).join("")}</div></section>`,

  beranda: () => {
    const kini = tanggal === hariIni();
    const semua = data.filter((t) => t.tanggal === tanggal).sort((a, b) => b.jam.localeCompare(a.jam));
    const dihitung = semua.filter((t) => !t.batal);
    const jumlahJual = dihitung.filter((t) => t.jenis === "Jual").length;
    const utang = daftarUtang().reduce((n, u) => n + u.sisa, 0);
    return `<header class="atas"><span class="redup">${orang.nama}</span><button class="teks" data-aksi="gantiOrang">Ganti orang</button></header>
      <nav class="hari" aria-label="Tanggal"><button data-aksi="geser" data-nilai="-1" aria-label="Hari sebelumnya">‹</button>
        <label><b>${kini ? "Hari ini" : namaTanggal(tanggal)}</b><span class="redup">${kini ? namaTanggal(tanggal) : "Ketuk untuk pilih tanggal"}</span>
          <input type="date" id="tanggal" value="${tanggal}" max="${hariIni()}" aria-label="Pilih tanggal"></label>
        <button data-aksi="geser" data-nilai="1" aria-label="Hari berikutnya" ${kini ? "disabled" : ""}>›</button></nav>
      ${kini ? "" : `<p class="mundur">Yang kamu catat sekarang masuk ke tanggal ${namaTanggal(tanggal)}.</p>`}
      <div class="menu">
        <button class="jual" data-aksi="mulai" data-nilai="jual"><b>Jual</b>${truk}</button>
        <button data-aksi="mulai" data-nilai="keluar"><b>Uang keluar</b><span class="redup">Solar, gaji, servis</span></button>
        <button data-aksi="buka" data-nilai="utang"><b>Terima bayar utang</b><span class="redup angka">${utang ? "Sisa " + rupiah(utang) : "Tidak ada utang"}</span></button>
        <button data-aksi="buka" data-nilai="grafik"><b>Grafik</b><span class="redup">6 bulan terakhir</span></button>
        <button data-aksi="buka" data-nilai="laporan"><b>Laporan</b><span class="redup">Laba rugi dan neraca</span></button>
      </div>
      <div class="ringkas angka"><div><span>Uang masuk</span><b>${rupiah(uangMasuk(dihitung))}</b></div><div><span>Uang keluar</span><b>${rupiah(uangKeluar(dihitung))}</b></div></div>
      <section class="daftar"><h2>Catatan ${kini ? "hari ini" : "tanggal ini"}${jumlahJual ? `, ${jumlahJual} penjualan` : ""}</h2>
        ${semua.map(barisCatatan).join("") || '<p class="kosongan">Belum ada catatan. Tekan Jual kalau ada truk keluar.</p>'}</section>`;
  },

  jual: () => {
    const f = isian, wajib = f.bayar === "Utang";
    return kepala("Jual") + `<div class="isi">
      <section><h2>Barang</h2><div class="pilih dua">${BARANG.map((b) => tombolPilih("pilihItem", b.nama, f.item)).join("")}</div></section>
      <section><h2>Jumlah</h2><div class="hitung angka"><button data-aksi="ubahJumlah" data-nilai="-1" aria-label="Kurangi">−</button>
        <button class="tengah" data-aksi="ketikJumlah">${angka(f.jumlah)} ${f.satuan}</button><button data-aksi="ubahJumlah" data-nilai="1" aria-label="Tambah">+</button></div></section>
      <section><h2>Harga per ${f.satuan}</h2><button class="ketuk angka" data-aksi="ketikHarga"><b>${f.harga ? rupiah(f.harga) : "Isi harga"}</b><span class="redup">Ubah</span></button></section>
      <section><h2>Cara bayar</h2><div class="pilih">${["Tunai", "Transfer", "Utang"].map((c) => tombolPilih("pilihBayar", c, f.bayar)).join("")}</div></section>
      <section><h2>Pembeli dan plat${wajib ? "" : ' <span class="redup">(boleh kosong)</span>'}</h2><div class="dua">
        <input class="kotak" data-isi="nama" maxlength="60" autocomplete="off" aria-label="Nama pembeli" placeholder="${wajib ? "Nama (wajib)" : "Nama pembeli"}" value="${aman(f.nama)}">
        <input class="kotak" data-isi="plat" maxlength="15" autocomplete="off" aria-label="Plat truk" placeholder="Plat truk" value="${aman(f.plat)}"></div>
        <div class="nama" id="saran">${saranNama()}</div></section></div>
      <div class="bawah"><div class="angka"><span>Total</span><b>${rupiah(Math.round(f.jumlah * f.harga))}</b></div>${tombolSimpan}</div>`;
  },

  keluar: () => {
    const f = isian;
    return kepala("Uang keluar") + `<div class="isi">
      <section><h2>Berapa?</h2><button class="ketuk besar angka" data-aksi="ketikTotal"><b>${rupiah(f.total)}</b><span class="redup">Ubah</span></button></section>
      <section><h2>Untuk apa?</h2><div class="pilih">${KATEGORI.map((k) => tombolPilih("pilihItem", k, f.item)).join("")}</div></section>
      <section><h2>Uangnya dari</h2><div class="pilih dua">${tombolPilih("pilihBayar", "Tunai", f.bayar, "Brankas (tunai)")}${tombolPilih("pilihBayar", "Transfer", f.bayar, "Bank (transfer)")}</div></section>
      <section><h2>Keterangan dan nota</h2>
        <input class="kotak" data-isi="catatan" maxlength="200" autocomplete="off" aria-label="Keterangan" placeholder="${f.item === "Lainnya" ? "Wajib, misalnya beli terpal" : "Boleh kosong"}" value="${aman(f.catatan)}">
        <label class="foto">${f.foto ? `<img src="${f.foto}" alt=""><span>Foto siap. Ketuk untuk ganti</span>` : "<span>Foto nota</span>"}<input type="file" id="foto" accept="image/*" aria-label="Foto nota"></label></section></div>
      <div class="bawah satu">${tombolSimpan}</div>`;
  },

  utang: () => kepala("Terima bayar utang") + `<section class="daftar">${daftarUtang().map((u) =>
    `<button class="baris" data-aksi="pilihUtang" data-nilai="${aman(u.nama)}"><b>${aman(u.nama)}</b><span class="uang angka">${rupiah(u.sisa)}</span><small>Ketuk kalau dia bayar</small></button>`).join("")
    || '<p class="kosongan">Semua pembeli sudah lunas.</p>'}</section>`,

  bayarUtang: () => {
    const f = isian;
    return kepala(aman(f.nama)) + `<div class="isi"><p>Sisa utang <b class="angka">${rupiah(f.sisa)}</b></p>
      <section><h2>Dibayar berapa?</h2><button class="ketuk besar angka" data-aksi="ketikTotal"><b>${rupiah(f.total)}</b><span class="redup">Ubah</span></button>
        ${f.total === f.sisa ? "" : '<button class="kedua" style="margin-top:8px" data-aksi="lunas">Lunas semua</button>'}</section>
      <section><h2>Cara bayar</h2><div class="pilih dua">${["Tunai", "Transfer"].map((c) => tombolPilih("pilihBayar", c, f.bayar)).join("")}</div></section></div>
      <div class="bawah"><div class="angka"><span>Sisa setelah ini</span><b>${rupiah(Math.max(0, f.sisa - f.total))}</b></div>${tombolSimpan}</div>`;
  },

  grafik: () => {
    const { isi, svg } = gambarGrafik();
    const b = isi.find((x) => x.bulan === bulanGrafik) || isi[5];
    return kepala("Grafik", false) + `<div class="isi"><section class="kartu"><h2>Uang masuk dan keluar</h2>
      <p class="legenda"><span><i class="k-masuk"></i>Uang masuk</span><span><i class="k-keluar"></i>Uang keluar</span><span class="redup">dalam juta rupiah</span></p>
      ${svg}<p aria-live="polite" id="detail"><b>${namaBulan(b.bulan)}</b> Bersih ${rupiah(b.masuk - b.keluar)}</p>
      <table><thead><tr><th>Bulan</th><th>Masuk</th><th>Keluar</th></tr></thead>
        <tbody>${isi.map((x) => `<tr class="${x.bulan === b.bulan ? "dipilih" : ""}"><th scope="row">${namaBulan(x.bulan, "short")}</th><td>${rupiah(x.masuk)}</td><td>${rupiah(x.keluar)}</td></tr>`).join("")}</tbody></table></section></div>`;
  },

  laporan: () => {
    const l = labaRugi(sah().filter((t) => t.tanggal.startsWith(bulanLaporan)));
    const n = neraca(bulanLaporan);
    const kini = bulanLaporan === hariIni().slice(0, 7);
    const judul = (teks) => `<tr><th class="judul" colspan="2">${teks}</th></tr>`;
    return kepala("Laporan", false) + `<nav class="hari" aria-label="Bulan"><button data-aksi="geserBulan" data-nilai="-1" aria-label="Bulan sebelumnya">‹</button>
        <label><b>${namaBulan(bulanLaporan)}</b></label><button data-aksi="geserBulan" data-nilai="1" aria-label="Bulan berikutnya" ${kini ? "disabled" : ""}>›</button></nav>
      <div class="isi"><section class="kartu"><h2>Laba rugi</h2><table>
        ${judul("Penjualan")}${l.jual.map((x) => barisAngka(...x)).join("")}${barisAngka("Total penjualan", l.totalJual, "jumlah")}
        ${judul("Biaya")}${l.biaya.map((x) => barisAngka(...x)).join("")}${barisAngka("Total biaya", l.totalBiaya, "jumlah")}
        ${barisAngka(l.laba < 0 ? "Rugi" : "Laba", l.laba, "akhir")}</table></section>
      <section class="kartu"><h2>Neraca sampai bulan ini</h2><table>
        ${judul("Aset")}${barisAngka("Kas dan bank", n.kas)}${barisAngka("Piutang pembeli", n.piutang)}${barisAngka("Total aset", n.aset, "akhir")}
        ${judul("Modal")}${barisAngka("Modal awal", MODAL_AWAL)}${barisAngka("Laba terkumpul", n.laba)}${barisAngka("Ambil pribadi", -n.pribadi)}${barisAngka("Total modal", n.modal, "akhir")}</table>
        <p class="${n.aset === n.modal ? "masuk" : "keluar"}">${n.aset === n.modal ? "✓ Seimbang" : "✗ Belum seimbang"}</p>
        <p class="redup">Neraca sederhana: alat berat dan utang usaha belum dihitung.</p></section></div>`;
  }
};

function gambar() {
  app.className = "layar-" + layar; // dipakai CSS untuk susunan layar laptop
  app.innerHTML = tampilan[layar]();
}
function buka(nama) {
  layar = nama;
  pesan.hidden = true;
  tutupLembar();
  gambar();
  scrollTo(0, 0);
}

// ---------- Lembar yang naik dari bawah ----------
function bukaLembar(isi) {
  lapis.innerHTML = `<div class="lembar" role="dialog" aria-modal="true">${isi}</div>`;
  lapis.hidden = false;
}
function tutupLembar() {
  lapis.hidden = true;
  lapis.innerHTML = "";
  ketikan = null;
}

// Papan angka besar. "selesai" dijalankan setelah tombol Selesai ditekan.
function bukaPapan(judul, awal, desimal, selesai) {
  ketikan = { teks: awal ? String(awal).replace(".", ",") : "", baru: true, desimal, selesai };
  const kunci = ["1", "2", "3", "4", "5", "6", "7", "8", "9", desimal ? "," : "000", "0", desimal ? "" : "00"];
  bukaLembar(`<h2>${judul}</h2><div class="layar-angka angka"><b id="tampil" aria-live="polite"></b><button class="teks" data-aksi="ketik" data-nilai="Hapus">Hapus</button></div>
    <div class="tombol">${kunci.map((k) => (k ? `<button data-aksi="ketik" data-nilai="${k}">${k}</button>` : "<span></span>")).join("")}</div>
    <button class="utama" data-aksi="selesaiKetik">Selesai</button>`);
  tampilkanKetikan();
}
function tampilkanKetikan() {
  $("#tampil").textContent = ketikan.desimal ? ketikan.teks || "0" : rupiah(Number(ketikan.teks));
}

function rincian(t) {
  const isi = [["Barang", t.jenis === "Jual" && namaItem(t)], ["Untuk", t.jenis === "Keluar" && t.item], ["Harga", t.harga && rupiah(t.harga)],
    ["Total", rupiah(t.total)], ["Cara bayar", t.bayar === "Utang" ? "Utang, belum dibayar" : t.bayar], ["Nama", t.nama], ["Plat", t.plat],
    ["Keterangan", t.catatan], ["Tanggal", namaTanggal(t.tanggal)], ["Dicatat oleh", t.petugas], ["Alasan batal", t.batal && `${t.alasan} (${t.pembatal})`]];
  return `<dl class="rinci angka">${isi.filter((x) => x[1]).map((x) => `<dt>${x[0]}</dt><dd>${aman(x[1])}</dd>`).join("")}</dl>
    ${t.foto ? `<img class="nota" src="${t.foto}" alt="Foto nota">` : ""}`;
}
function tombolWa(t) {
  if (t.jenis === "Keluar") return "";
  const nota = ["CV Melca Group", `Nota ${t.no}, ${namaTanggal(t.tanggal)}`, t.jenis === "Jual" ? `${namaItem(t)} x ${rupiah(t.harga)}` : "Bayar utang",
    `Total ${rupiah(t.total)}`, `Cara bayar: ${t.bayar}`, t.nama && `Nama: ${t.nama}`, t.plat && `Plat: ${t.plat}`].filter(Boolean).join("\n");
  return `<a class="kedua" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(nota)}">Kirim nota lewat WhatsApp</a>`;
}

// ---------- Menyimpan catatan ----------
function yangKurang(f) {
  if (f.jenis === "Jual") {
    if (!(f.jumlah > 0)) return "Isi jumlahnya dulu.";
    if (!f.harga) return "Isi harganya dulu.";
    if (f.bayar === "Utang" && !f.nama.trim()) return "Kalau utang, isi nama pembelinya.";
    return "";
  }
  if (!f.total) return "Isi jumlah uangnya dulu.";
  if (!f.item) return "Pilih uangnya untuk apa.";
  if (f.item === "Lainnya" && !f.catatan.trim()) return "Tulis uangnya untuk apa.";
  if (f.jenis === "Bayar utang" && f.total > f.sisa) return `Kebanyakan. Sisa utangnya ${rupiah(f.sisa)}.`;
  return "";
}

function simpan() {
  const kurang = yangKurang(isian);
  if (kurang) return beriPesan(kurang);
  const asal = layar;
  const { sisa, ...t } = isian; // sisa utang tidak ikut disimpan
  // "pak budi" dan "Pak Budi" dianggap orang yang sama
  t.nama = t.nama.trim();
  t.nama = namaPembeli().find((n) => n.toLowerCase() === t.nama.toLowerCase()) || t.nama;
  t.plat = t.plat.trim().toUpperCase();
  t.catatan = t.catatan.trim();
  if (t.jenis === "Jual") t.total = Math.round(t.jumlah * t.harga);
  const kini = new Date();
  Object.assign(t, { id: "t-" + Date.now(), no: nomorBaru(data, t.jenis), tanggal, jam: `${dua(kini.getHours())}:${dua(kini.getMinutes())}`, petugas: orang.nama, batal: false });
  data.push(t);
  const tersimpan = simpanData();
  buka("beranda");
  bukaLembar(`<div class="sukses">${centang}<div><h1>Tersimpan</h1><p class="redup">Nomor ${t.no}</p></div></div>${rincian(t)}
    ${tombolWa(t)}<button class="kedua" data-aksi="${asal === "bayarUtang" ? "buka" : "mulai"}" data-nilai="${asal === "bayarUtang" ? "utang" : asal}">Catat lagi</button>
    <button class="utama" data-aksi="tutup">Selesai</button>`);
  if (!tersimpan) beriPesan("Browser ini tidak bisa menyimpan. Catatan hilang kalau halaman ditutup.");
}

// Foto dikecilkan dulu supaya muat di penyimpanan browser
async function ambilFoto(file) {
  if (!file) return;
  const alamat = URL.createObjectURL(file);
  try {
    const gbr = new Image();
    gbr.src = alamat;
    await gbr.decode();
    const skala = Math.min(1, 640 / Math.max(gbr.width, gbr.height));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.round(gbr.width * skala);
    kanvas.height = Math.round(gbr.height * skala);
    kanvas.getContext("2d").drawImage(gbr, 0, 0, kanvas.width, kanvas.height);
    isian.foto = kanvas.toDataURL("image/jpeg", 0.6);
    gambar();
  } catch (e) {
    beriPesan("Fotonya tidak bisa dibuka. Coba foto ulang.");
  }
  URL.revokeObjectURL(alamat);
}

// ---------- Aksi semua tombol ----------
const aksi = {
  buka,
  simpan,
  tutup: tutupLembar,
  kembali() { buka(layar === "bayarUtang" ? "utang" : "beranda"); },
  ketikPin(a) {
    pinDiketik = a === "Hapus" ? pinDiketik.slice(0, -1) : pinDiketik + a;
    pesanPin = "";
    if (pinDiketik.length === 6) {
      orang = PENGGUNA.find((p) => p.pin === pinDiketik);
      pinDiketik = "";
      if (orang) return buka("beranda");
      pesanPin = "PIN salah. Coba lagi.";
    }
    gambar();
  },
  gantiOrang() { orang = null; tanggal = hariIni(); buka("pin"); },
  geser(n) { tanggal = geserHari(tanggal, Number(n)); gambar(); },
  geserBulan(n) {
    const [tahun, bulan] = bulanLaporan.split("-").map(Number);
    bulanLaporan = keTanggal(new Date(tahun, bulan - 1 + Number(n), 1)).slice(0, 7);
    gambar();
  },
  pilihBulan(b) { bulanGrafik = b; gambar(); },

  mulai(jenis) {
    const kosong = { nama: "", plat: "", catatan: "", foto: "", bayar: "Tunai" };
    if (jenis === "jual") isian = { ...kosong, jenis: "Jual", item: BARANG[0].nama, jumlah: 1, satuan: BARANG[0].satuan, harga: BARANG[0].harga };
    else isian = { ...kosong, jenis: "Keluar", item: "", total: 0 };
    buka(jenis);
    if (jenis === "keluar") aksi.ketikTotal();
  },
  pilihUtang(nama) {
    const { sisa } = daftarUtang().find((u) => u.nama === nama);
    isian = { jenis: "Bayar utang", item: "Bayar utang", nama, sisa, total: 0, bayar: "Tunai", plat: "", catatan: "", foto: "" };
    buka("bayarUtang");
  },
  pilihItem(nama) {
    isian.item = nama;
    if (isian.jenis === "Jual") {
      const { harga, satuan } = BARANG.find((b) => b.nama === nama);
      Object.assign(isian, { harga, satuan });
    }
    gambar();
  },
  pilihBayar(cara) { isian.bayar = cara; gambar(); },
  pilihNama(nama) { isian.nama = nama; gambar(); },
  ubahJumlah(n) {
    const baru = isian.jumlah + Number(n);
    if (baru >= 1 && baru <= 9999) isian.jumlah = baru;
    gambar();
  },
  lunas() { isian.total = isian.sisa; gambar(); },

  ketikJumlah() { bukaPapan(`Jumlah (${isian.satuan})`, isian.jumlah, true, (n) => { if (n > 0) isian.jumlah = n; }); },
  ketikHarga() { bukaPapan(`Harga per ${isian.satuan}`, isian.harga, false, (n) => { isian.harga = n; }); },
  ketikTotal() { bukaPapan(isian.jenis === "Keluar" ? "Uang keluar berapa?" : "Dibayar berapa?", isian.total, false, (n) => { isian.total = n; }); },
  ketik(k) {
    if (k === "Hapus") ketikan.teks = ketikan.teks.slice(0, -1);
    else {
      const teks = ((ketikan.baru ? "" : ketikan.teks) + k).replace(/^,/, "0,").replace(/^0+(?=\d)/, "");
      if (ketikan.desimal ? !/^\d{1,4}(,\d{0,2})?$/.test(teks) : teks.length > 10) return;
      ketikan.teks = teks;
    }
    ketikan.baru = false; // ketikan pertama mengganti angka lama
    tampilkanKetikan();
  },
  selesaiKetik() {
    ketikan.selesai(Number(ketikan.teks.replace(",", ".")) || 0);
    tutupLembar();
    gambar();
  },

  rinci(id) {
    const t = data.find((x) => x.id === id);
    const batalkan = orang.peran === "Admin"
      ? `<button class="teks keluar" data-aksi="mauBatal" data-nilai="${aman(id)}">Salah catat? Batalkan</button>`
      : '<p class="redup">Salah catat? Minta admin membatalkan.</p>';
    bukaLembar(`<h1>${t.no}${t.batal ? ", batal" : ""}</h1>${rincian(t)}${t.batal ? "" : tombolWa(t) + batalkan}<button class="utama" data-aksi="tutup">Tutup</button>`);
  },
  mauBatal(id) {
    bukaLembar(`<h1>Batalkan catatan ini?</h1><p>Catatannya tetap kelihatan dengan tanda batal, dan uangnya tidak dihitung lagi.</p>
      <input class="kotak" id="alasan" maxlength="120" autocomplete="off" aria-label="Alasan" placeholder="Alasannya, misalnya salah harga">
      <button class="utama" data-aksi="batalkan" data-nilai="${aman(id)}">Batalkan catatan</button><button class="kedua" data-aksi="tutup">Tidak jadi</button>`);
    $("#alasan").focus();
  },
  batalkan(id) {
    const alasan = $("#alasan").value.trim();
    if (!alasan) return beriPesan("Tulis dulu alasannya.");
    const t = data.find((x) => x.id === id);
    const utang = daftarUtang().find((u) => u.nama === t.nama);
    if (t.jenis === "Jual" && t.bayar === "Utang" && (!utang || utang.sisa < t.total)) {
      return beriPesan("Utang ini sudah pernah dibayar. Batalkan dulu pembayaran utangnya.");
    }
    Object.assign(t, { batal: true, alasan, pembatal: orang.nama });
    simpanData();
    tutupLembar();
    gambar();
  }
};

// ---------- Menunggu klik dan ketikan ----------
document.addEventListener("click", (e) => {
  const tombol = e.target.closest("[data-aksi]");
  if (tombol) {
    pesan.hidden = true;
    aksi[tombol.dataset.aksi](tombol.dataset.nilai);
  } else if (e.target === lapis && !$("#alasan")) tutupLembar();
});
document.addEventListener("input", (e) => {
  const kolom = e.target.dataset.isi;
  if (!kolom) return;
  isian[kolom] = e.target.value;
  if (kolom === "nama") $("#saran").innerHTML = saranNama();
});
document.addEventListener("change", (e) => {
  if (e.target.id === "tanggal" && e.target.value) {
    tanggal = e.target.value > hariIni() ? hariIni() : e.target.value;
    gambar();
  }
  if (e.target.id === "foto") ambilFoto(e.target.files[0]);
});
document.addEventListener("keydown", (e) => {
  // Papan angka dan lembar juga bisa dipakai lewat keyboard laptop
  if (ketikan) {
    if (/^[\d,]$/.test(e.key) && (e.key !== "," || ketikan.desimal)) return aksi.ketik(e.key);
    if (e.key === "Backspace") return aksi.ketik("Hapus");
    if (e.key === "Enter") { e.preventDefault(); return aksi.selesaiKetik(); }
  }
  if (e.key === "Escape" && !lapis.hidden) return tutupLembar();
  if (layar === "pin" && /^\d$/.test(e.key)) aksi.ketikPin(e.key);
  if (layar === "pin" && e.key === "Backspace") aksi.ketikPin("Hapus");
  if (e.key === "Enter" && e.target.matches(".kolom")) aksi.pilihBulan(e.target.dataset.nilai);
});
// Arahkan mouse ke batang grafik untuk melihat rinciannya
document.addEventListener("mouseover", (e) => {
  const kolom = e.target.closest(".kolom");
  if (kolom && kolom.dataset.nilai !== bulanGrafik) aksi.pilihBulan(kolom.dataset.nilai);
});

gambar();
