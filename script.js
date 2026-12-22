// Data contoh, bukan data asli
const data = [
  { jenis: "Penjualan", ket: "Pasir 1 truk", jumlah: 500000 },
  { jenis: "Pengeluaran", ket: "Solar", jumlah: 150000 }
];
const ambil = (id) => document.getElementById(id);
const rupiah = (n) => "Rp " + n.toLocaleString("id-ID");

function tampilkan() {
  ambil("daftar").innerHTML = "";
  let total = 0;
  data.forEach((t) => {
    total += t.jenis === "Penjualan" ? t.jumlah : -t.jumlah;
    const li = document.createElement("li");
    li.textContent = `${t.jenis} - ${t.ket}: ${rupiah(t.jumlah)}`;
    ambil("daftar").appendChild(li);
  });
  ambil("total").textContent = rupiah(total);
}

ambil("form").addEventListener("submit", (e) => {
  e.preventDefault();
  data.push({
    jenis: ambil("jenis").value,
    ket: ambil("ket").value,
    jumlah: Number(ambil("jumlah").value)
  });
  e.target.reset();
  tampilkan();
});

tampilkan();