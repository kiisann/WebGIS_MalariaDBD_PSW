// =====================================================================
// MODUL DATABASE & CRUD (Supabase PostgreSQL/PostGIS + Fallback Lokal)
// =====================================================================
window.DB = (() => {
  let client = null;
  let isLive = false;
  const LS_PERIODE = "ik11_pesawaran_periode_v1";
  const LS_LAPORAN = "ik11_pesawaran_laporan_v1";

  function init() {
    const { SUPABASE_URL, SUPABASE_ANON_KEY } = window.APP_CONFIG;
    if (SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase) {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      isLive = true;
    } else {
      isLive = false;
    }
    const badge = document.getElementById("dbStatusBadge");
    if (badge) {
      badge.className = "status-badge " + (isLive ? "live" : "demo");
      badge.textContent = isLive ? "🟢 Terhubung ke Supabase PostGIS" : "🟡 Mode Demo Lokal (Isi js/config.js)";
    }
    return isLive;
  }

  async function fetchKecamatan() {
    if (isLive) {
      const { data, error } = await client.from("v_kecamatan_geojson").select("*");
      if (error) throw error;
      return data;
    }
    return window.SEED_KECAMATAN;
  }

  async function fetchHabitat() {
    if (isLive) {
      const { data, error } = await client.from("v_habitat_geojson").select("*");
      if (error) throw error;
      return data;
    }
    return window.SEED_HABITAT;
  }

  async function fetchPeriode() {
    if (isLive) {
      const { data, error } = await client.from("data_periode_vektor").select("*").order("tahun", { ascending: true });
      if (error) throw error;
      return data;
    }
    const saved = localStorage.getItem(LS_PERIODE);
    if (saved) return JSON.parse(saved);
    localStorage.setItem(LS_PERIODE, JSON.stringify(window.SEED_PERIODE));
    return [...window.SEED_PERIODE];
  }

  async function upsertPeriode(rows) {
    const payload = Array.isArray(rows) ? rows : [rows];
    if (isLive) {
      const { error } = await client.from("data_periode_vektor").upsert(payload, { onConflict: "wadmkc,tahun" });
      if (error) throw error;
      return;
    }
    const list = await fetchPeriode();
    for (const r of payload) {
      const idx = list.findIndex(x => x.wadmkc === r.wadmkc && Number(x.tahun) === Number(r.tahun));
      if (idx >= 0) list[idx] = { ...list[idx], ...r };
      else list.push({ id: Date.now() + Math.random(), ...r });
    }
    localStorage.setItem(LS_PERIODE, JSON.stringify(list));
  }

  async function deletePeriodeByYear(tahun) {
    if (isLive) {
      const { error } = await client.from("data_periode_vektor").delete().eq("tahun", Number(tahun));
      if (error) throw error;
      return;
    }
    const list = (await fetchPeriode()).filter(x => Number(x.tahun) !== Number(tahun));
    localStorage.setItem(LS_PERIODE, JSON.stringify(list));
  }

  async function fetchLaporan() {
    if (isLive) {
      const { data, error } = await client.from("laporan_habitat").select("*").order("id", { ascending: false });
      if (error) throw error;
      return data;
    }
    const saved = localStorage.getItem(LS_LAPORAN);
    if (saved) return JSON.parse(saved);
    localStorage.setItem(LS_LAPORAN, JSON.stringify(window.SEED_LAPORAN));
    return [...window.SEED_LAPORAN];
  }

  async function saveLaporan(item) {
    if (isLive) {
      if (item.id) {
        const { id, ...rest } = item;
        const { error } = await client.from("laporan_habitat").update(rest).eq("id", id);
        if (error) throw error;
      } else {
        const { id, ...rest } = item;
        const { error } = await client.from("laporan_habitat").insert(rest);
        if (error) throw error;
      }
      return;
    }
    const list = await fetchLaporan();
    if (item.id) {
      const idx = list.findIndex(x => Number(x.id) === Number(item.id));
      if (idx >= 0) list[idx] = { ...list[idx], ...item };
    } else {
      list.unshift({ ...item, id: Date.now() });
    }
    localStorage.setItem(LS_LAPORAN, JSON.stringify(list));
  }

  async function deleteLaporan(id) {
    if (isLive) {
      const { error } = await client.from("laporan_habitat").delete().eq("id", id);
      if (error) throw error;
      return;
    }
    const list = (await fetchLaporan()).filter(x => Number(x.id) !== Number(id));
    localStorage.setItem(LS_LAPORAN, JSON.stringify(list));
  }

  async function rpcRadiusQuery(lon, lat, radiusM) {
    if (isLive) {
      const { data, error } = await client.rpc("analisis_radius_habitat", {
        p_lon: lon, p_lat: lat, p_radius_m: radiusM
      });
      if (!error && data) return { ...data, engine: "PostGIS SQL (ST_DWithin & ST_Contains)" };
    }
    return null;
  }

  return {
    init, isLive: () => isLive,
    fetchKecamatan, fetchHabitat, fetchPeriode,
    upsertPeriode, deletePeriodeByYear,
    fetchLaporan, saveLaporan, deleteLaporan, rpcRadiusQuery
  };
})();
