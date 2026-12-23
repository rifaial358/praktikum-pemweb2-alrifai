// ===== LAPORAN: semua hitungan, grafik, laba rugi, dan neraca =====

const jumlahkan = (daftar) => daftar.reduce((total, t) => total + t.total, 0);
const sah = () => data.filter((t) => !t.batal); // yang dibatalkan tidak dihitung

// Uang yang benar-benar masuk. Penjualan utang belum dihitung sampai dibayar.
const uangMasuk = (daftar) => jumlahkan(daftar.filter((t) => t.jenis !== "Keluar" && t.bayar !== "Utang"));
const uangKeluar = (daftar) => jumlahkan(daftar.filter((t) => t.jenis === "Keluar"));

// Sisa utang tiap pembeli
function daftarUtang() {
  const sisa = {};
  sah().forEach((t) => {
    if (t.jenis === "Jual" && t.bayar === "Utang") sisa[t.nama] = (sisa[t.nama] || 0) + t.total;
    if (t.jenis === "Bayar utang") sisa[t.nama] = (sisa[t.nama] || 0) - t.total;
  });
  return Object.entries(sisa).filter(([, n]) => n > 0).map(([nama, n]) => ({ nama, sisa: n }));
}

// Mengelompokkan total berdasarkan nama barang atau kategori
function kelompok(daftar) {
  const hasil = {};
  daftar.forEach((t) => { hasil[t.item] = (hasil[t.item] || 0) + t.total; });
  return Object.entries(hasil);
}

// Laba rugi = penjualan - biaya. "Ambil pribadi" bukan biaya usaha.
function labaRugi(daftar) {
  const jual = daftar.filter((t) => t.jenis === "Jual");
  const biaya = daftar.filter((t) => t.jenis === "Keluar" && t.item !== "Ambil pribadi");
  return {
    jual: kelompok(jual), biaya: kelompok(biaya),
    totalJual: jumlahkan(jual), totalBiaya: jumlahkan(biaya),
    laba: jumlahkan(jual) - jumlahkan(biaya)
  };
}

// Neraca sampai akhir bulan yang dipilih: aset harus sama dengan modal
function neraca(bulan) {
  const daftar = sah().filter((t) => t.tanggal.slice(0, 7) <= bulan);
  const utang = daftar.filter((t) => t.jenis === "Jual" && t.bayar === "Utang");
  const dibayar = daftar.filter((t) => t.jenis === "Bayar utang");
  const kas = MODAL_AWAL + uangMasuk(daftar) - uangKeluar(daftar);
  const piutang = jumlahkan(utang) - jumlahkan(dibayar);
  const laba = labaRugi(daftar).laba;
  const pribadi = jumlahkan(daftar.filter((t) => t.item === "Ambil pribadi"));
  return { kas, piutang, aset: kas + piutang, laba, pribadi, modal: MODAL_AWAL + laba - pribadi };
}

// Grafik batang uang masuk dan keluar, digambar pakai SVG
function gambarGrafik() {
  const isi = bulanTerakhir(6).map((bulan) => {
    const daftar = sah().filter((t) => t.tanggal.startsWith(bulan));
    return { bulan, masuk: uangMasuk(daftar), keluar: uangKeluar(daftar) };
  });
  const terbesar = Math.max(1000000, ...isi.map((b) => Math.max(b.masuk, b.keluar)));
  const pangkat = 10 ** Math.floor(Math.log10(terbesar / 4));
  const langkah = [1, 2, 2.5, 5, 10].map((n) => n * pangkat).find((n) => n * 4 >= terbesar);
  const puncak = langkah * 4;
  const tinggi = (n) => (n / puncak) * 180;

  const batang = (x, n, kelas) => {
    const t = tinggi(n), r = Math.min(4, t);
    return `<path class="${kelas}" d="M${x} 200v${-(t - r)}q0 ${-r} ${r} ${-r}h${20 - 2 * r}q${r} 0 ${r} ${r}v${t - r}z"/>`;
  };
  const garis = [0, 1, 2, 3, 4].map((i) => {
    const y = 200 - i * 45;
    return `<line x1="34" x2="400" y1="${y}" y2="${y}"/><text x="28" y="${y + 4}" text-anchor="end">${angka(i * langkah / 1000000)}</text>`;
  }).join("");
  const kolom = isi.map((b, i) => {
    const x = 34 + i * 61;
    return `<g class="kolom" data-aksi="pilihBulan" data-nilai="${b.bulan}" tabindex="0" role="button"
      aria-label="${namaBulan(b.bulan)}: masuk ${rupiah(b.masuk)}, keluar ${rupiah(b.keluar)}">
      <rect class="alas" x="${x}" y="10" width="61" height="212" rx="6"/>
      ${batang(x + 9, b.masuk, "b-masuk")}${batang(x + 31, b.keluar, "b-keluar")}
      <text x="${x + 30}" y="217" text-anchor="middle">${namaBulan(b.bulan, "short")}</text></g>`;
  }).join("");

  return {
    isi,
    svg: `<svg class="grafik" viewBox="0 0 400 226" role="group" aria-label="Grafik uang masuk dan keluar 6 bulan">${garis}${kolom}</svg>`
  };
}
