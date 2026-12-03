// =====================================================================
// MODUL CRUD INTERAKTIF (Tambah / Ubah / Hapus Periode & Titik Laporan)
// =====================================================================
window.CrudUI = (() => {
  async function reloadData(focusYear) {
    window.AppState.periodeList = await window.DB.fetchPeriode();
    window.AppState.laporanList = await window.DB.fetchLaporan();
    syncYearSlider(focusYear || window.AppState.activeYear);
    renderKecamatanLayer();
    renderLaporanMarkers();
    renderLaporanList();
  }

  function renderLaporanList() {
    const el = document.getElementById("laporanList");
    const list = window.AppState.laporanList;
    if (!list.length) {
      el.innerHTML = `<div class="hint">Belum ada titik laporan lapangan.</div>`;
      return;
    }
    el.innerHTML = list.map(l => `
      <div class="lap-item">
        <div class="lap-item-head">
          <span>${l.nama_lokasi}</span>
          <span class="pill ${l.status_risiko}">${l.status_risiko}</span>
        </div>
        <div>${l.jenis_habitat} &middot; Kec. ${l.wadmkc || "-"} (${Number(l.latitude).toFixed(4)}, ${Number(l.longitude).toFixed(4)})</div>
        <div class="lap-actions">
          <button class="mini-btn" onclick="window.CrudUI.editLaporan(${l.id})">✏️ Ubah</button>
          <button class="mini-btn del" onclick="window.CrudUI.removeLaporan(${l.id})">🗑️ Hapus</button>
        </div>
      </div>
    `).join("");
  }

  function editLaporan(id) {
    const l = window.AppState.laporanList.find(x => Number(x.id) === Number(id));
    if (!l) return;
    document.getElementById("lapId").value = l.id;
    document.getElementById("lapNama").value = l.nama_lokasi;
    document.getElementById("lapJenis").value = l.jenis_habitat;
    document.getElementById("lapRisiko").value = l.status_risiko;
    document.getElementById("lapLat").value = l.latitude;
    document.getElementById("lapLon").value = l.longitude;
    document.getElementById("lapCatatan").value = l.catatan || "";
    showToast("Mode edit aktif — ubah data lalu klik Simpan Titik.");
  }

  async function removeLaporan(id) {
    await window.DB.deleteLaporan(id);
    await reloadData();
    showToast("Titik laporan berhasil dihapus dari database!");
  }

  window.resetLaporanForm = function() {
    document.getElementById("formLaporan").reset();
    document.getElementById("lapId").value = "";
  };

  // Demo 1-Klik: Menambahkan 1 periode baru (2026) untuk 11 kecamatan saat presentasi!
  window.batchInsertDemo2026 = async function() {
    const base2025 = window.AppState.periodeList.filter(p => Number(p.tahun) === 2025);
    const rows2026 = base2025.map(r => {
      // Simulasi anomali basah 2026 (+18% hujan pada pesisir & dataran rendah) agar perubahan warna peta terlihat jelas!
      const isHotspot = ["Gedong Tataan", "Teluk Pandan", "Negeri Katon", "Tegineneng", "Punduh Pidada"].includes(r.wadmkc);
      const hujan26 = Number((Number(r.curah_hujan_mm) * (isHotspot ? 1.18 : 1.08)).toFixed(2));
      const dbd26 = Math.round(Number(r.kasus_dbd) * (isHotspot ? 1.25 : 1.05));
      const mal26 = Math.round(Number(r.kasus_malaria) * (isHotspot ? 1.15 : 1.0));
      return {
        wadmkc: r.wadmkc,
        tahun: 2026,
        curah_hujan_mm: hujan26,
        kasus_dbd: dbd26,
        kasus_malaria: mal26,
        ctps_phbs_pct: Number(r.ctps_phbs_pct),
        sumber_data: "Input Live Demo Periode 2026 (Proyeksi BMKG/Uji)"
      };
    });

    await window.DB.upsertPeriode(rows2026);
    await reloadData(2026);
    openTab("peta");
    showToast("✅ Periode 2026 berhasil disimpan! Peta & slider langsung diperbarui.");
  };

  window.deleteSelectedPeriod = async function() {
    const yr = Number(document.getElementById("crudTahun").value);
    if (yr <= 2025 && !confirm(`Yakin ingin menghapus seluruh data tahun ${yr}?`)) return;
    await window.DB.deletePeriodeByYear(yr);
    await reloadData(2025);
    showToast(`🗑️ Data periode ${yr} berhasil dihapus.`);
  };

  window.addEventListener("DOMContentLoaded", () => {
    document.getElementById("formPeriode").addEventListener("submit", async e => {
      e.preventDefault();
      const tahun = Number(document.getElementById("crudTahun").value);
      const row = {
        wadmkc: document.getElementById("crudKec").value,
        tahun,
        curah_hujan_mm: Number(document.getElementById("crudHujan").value),
        kasus_dbd: Number(document.getElementById("crudDbd").value),
        kasus_malaria: Number(document.getElementById("crudMalaria").value),
        ctps_phbs_pct: Number(document.getElementById("crudPhbs").value),
        sumber_data: "Input Manual WebGIS (CRUD)"
      };
      await window.DB.upsertPeriode(row);
      await reloadData(tahun);
      showToast(`✅ Data ${row.wadmkc} (${tahun}) tersimpan & peta diperbarui!`);
    });

    document.getElementById("formLaporan").addEventListener("submit", async e => {
      e.preventDefault();
      const lat = Number(document.getElementById("lapLat").value);
      const lon = Number(document.getElementById("lapLon").value);
      // Deteksi kecamatan otomatis via Turf jika mode lokal (di Supabase otomatis via trigger PostGIS)
      let wadmkc = "";
      try {
        const pt = turf.point([lon, lat]);
        for (const k of window.AppState.kecList) {
          if (turf.booleanPointInPolygon(pt, { type: "Feature", geometry: k.geojson, properties: {} })) {
            wadmkc = k.wadmkc; break;
          }
        }
      } catch (err) {}

      const item = {
        id: document.getElementById("lapId").value ? Number(document.getElementById("lapId").value) : undefined,
        nama_lokasi: document.getElementById("lapNama").value.trim(),
        jenis_habitat: document.getElementById("lapJenis").value,
        wadmkc,
        status_risiko: document.getElementById("lapRisiko").value,
        latitude: lat,
        longitude: lon,
        catatan: document.getElementById("lapCatatan").value.trim()
      };
      await window.DB.saveLaporan(item);
      resetLaporanForm();
      await reloadData();
      showToast("✅ Titik laporan habitat tersimpan ke database!");
    });
  });

  return { renderLaporanList, editLaporan, removeLaporan };
})();
