// =====================================================================
// MODUL ANALISIS SPASIAL & SKOR PRIORITAS BERBOBOT (DSS)
// =====================================================================
window.Analysis = (() => {
  function minMaxNorm(val, min, max) {
    if (max <= min) return 0;
    return Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
  }

  function invMinMaxNorm(val, min, max) {
    if (max <= min) return 0;
    return Math.max(0, Math.min(100, ((max - val) / (max - min)) * 100));
  }

  function classifyPriority(score) {
    const { tinggi, sedang } = window.APP_CONFIG.THRESHOLDS;
    if (score >= tinggi) return "Tinggi";
    if (score >= sedang) return "Sedang";
    return "Rendah";
  }

  function getRecommendation(kelas) {
    if (kelas === "Tinggi") {
      return "Fokus Fogging Terarah, larvasidasi intensif pada tambak telantar/genangan, dan intervensi cepat PSN 3M Plus oleh Puskesmas & Dinkes.";
    }
    if (kelas === "Sedang") {
      return "Penguatan PSN 3M Plus berbasis masyarakat, pemantauan jentik berkala, dan kesiapsiagaan logistik menjelang puncak musim hujan.";
    }
    return "Surveilans epidemiologi rutin dan edukasi berkelanjutan Perilaku Hidup Bersih dan Sehat (CTPS/PHBS).";
  }

  // Menghitung skor berbobot seluruh kecamatan untuk 1 tahun aktif
  // Skala curah hujan menggunakan min-max lintas semua periode agar lonjakan/penurunan hujan antar-tahun langsung terlihat pada peta!
  function computeYearMetrics(kecList, periodeList, activeYear) {
    const W = window.APP_CONFIG.WEIGHTS;
    const yearRows = periodeList.filter(p => Number(p.tahun) === Number(activeYear));
    const rowMap = new Map(yearRows.map(r => [r.wadmkc, r]));

    const allCh = periodeList.map(p => Number(p.curah_hujan_mm));
    const chMin = Math.min(...allCh);
    const chMax = Math.max(...allCh);

    const paparVals = kecList.map(k => Number(k.luas_papar_ha));
    const kepVals = kecList.map(k => Number(k.kepadatan_2025));

    const combined = kecList.map(k => {
      const p = rowMap.get(k.wadmkc) || { curah_hujan_mm: 2500, kasus_dbd: 0, kasus_malaria: 0, ctps_phbs_pct: 80 };
      const totalKasus = Number(p.kasus_dbd) + Number(p.kasus_malaria);
      const ir = k.penduduk_2025 > 0 ? (totalKasus / Number(k.penduduk_2025)) * 10000 : 0;
      return {
        ...k,
        tahun: Number(activeYear),
        curah_hujan_mm: Number(p.curah_hujan_mm),
        kasus_dbd: Number(p.kasus_dbd),
        kasus_malaria: Number(p.kasus_malaria),
        total_kasus: totalKasus,
        ir_gabungan: Number(ir.toFixed(2)),
        ctps_phbs_pct: Number(p.ctps_phbs_pct)
      };
    });

    const irVals = combined.map(c => c.ir_gabungan);
    const phbsVals = combined.map(c => c.ctps_phbs_pct);

    const paparMin = Math.min(...paparVals), paparMax = Math.max(...paparVals);
    const kepMin = Math.min(...kepVals), kepMax = Math.max(...kepVals);
    const irMin = Math.min(...irVals), irMax = Math.max(...irVals);
    const phbsMin = Math.min(...phbsVals), phbsMax = Math.max(...phbsVals);

    return combined.map(c => {
      const sPapar = minMaxNorm(c.luas_papar_ha, paparMin, paparMax);
      const sIr = minMaxNorm(c.ir_gabungan, irMin, irMax);
      const sHujan = minMaxNorm(c.curah_hujan_mm, chMin, chMax);
      const sKep = minMaxNorm(c.kepadatan_2025, kepMin, kepMax);
      const sPhbs = invMinMaxNorm(c.ctps_phbs_pct, phbsMin, phbsMax);

      const skor = Number((
        W.papar * sPapar +
        W.ir * sIr +
        W.hujan * sHujan +
        W.kepadatan * sKep +
        W.phbs * sPhbs
      ).toFixed(2));

      return {
        ...c,
        skor_prioritas: skor,
        kelas_prioritas: classifyPriority(skor),
        breakdown: {
          papar: Number((W.papar * sPapar).toFixed(1)),
          ir: Number((W.ir * sIr).toFixed(1)),
          hujan: Number((W.hujan * sHujan).toFixed(1)),
          kepadatan: Number((W.kepadatan * sKep).toFixed(1)),
          phbs: Number((W.phbs * sPhbs).toFixed(1))
        }
      };
    });
  }

  // Fallback analisis spasial lokal menggunakan Turf.js (jika Supabase belum diisi)
  function turfRadiusQuery(lon, lat, radiusM, kecList, habitatList) {
    const pt = turf.point([lon, lat]);
    const buf = turf.buffer(pt, radiusM / 1000, { units: "kilometers" });

    let kecNama = "Di luar batas Kabupaten Pesawaran";
    for (const k of kecList) {
      const poly = { type: "Feature", geometry: k.geojson, properties: {} };
      if (turf.booleanPointInPolygon(pt, poly)) {
        kecNama = k.wadmkc;
        break;
      }
    }

    let jmlHab = 0, jmlTelantar = 0, totalLuas = 0;
    for (const h of habitatList) {
      try {
        const feat = { type: "Feature", geometry: h.geojson, properties: {} };
        if (turf.booleanIntersects(buf, feat)) {
          jmlHab++;
          totalLuas += Number(h.luas_ha || 0);
          if ((h.jenis_habitat || "").toLowerCase().includes("terlantar") || (h.jenis_habitat || "").toLowerCase().includes("telantar")) {
            jmlTelantar++;
          }
        }
      } catch (e) {}
    }

    return {
      kecamatan: kecNama,
      radius_m: radiusM,
      jumlah_habitat_terdeteksi: jmlHab,
      jumlah_tambak_telantar: jmlTelantar,
      total_luas_habitat_ha: Number(totalLuas.toFixed(2)),
      engine: "Turf.js Spatial Query (Buffer + Intersects + Point-in-Polygon)"
    };
  }

  return { computeYearMetrics, classifyPriority, getRecommendation, turfRadiusQuery };
})();
