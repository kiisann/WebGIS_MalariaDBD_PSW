-- =====================================================================
-- SKEMA DATABASE POSTGIS — WEBGIS ZONA PRIORITAS VEKTOR MALARIA & DBD
-- Kabupaten Pesawaran | Kelompok IK-11 (Ilmu Komputer FMIPA Unila)
-- Jalankan file ini di Supabase SQL Editor (langkah 1)
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Tabel Master 11 Kecamatan Kabupaten Pesawaran (Geometri EPSG:4326)
CREATE TABLE IF NOT EXISTS public.kecamatan_pesawaran (
    id SERIAL PRIMARY KEY,
    wadmkc TEXT UNIQUE NOT NULL,
    luas_km2 NUMERIC(10, 2) NOT NULL,
    luas_papar_ha NUMERIC(10, 2) NOT NULL DEFAULT 0,
    jumlah_objek_habitat INTEGER NOT NULL DEFAULT 0,
    luas_habitat_ha NUMERIC(10, 2) NOT NULL DEFAULT 0,
    penduduk_2025 INTEGER NOT NULL DEFAULT 0,
    kepadatan_2025 NUMERIC(10, 2) NOT NULL DEFAULT 0,
    centroid_lon NUMERIC(10, 6),
    centroid_lat NUMERIC(10, 6),
    geom GEOMETRY(MultiPolygon, 4326) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel Dinamis Runtun Waktu per Kecamatan & Tahun (2021-2025 + 2026+)
-- Mendukung CRUD penuh (Tambah/Ubah/Hapus) dari aplikasi WebGIS
CREATE TABLE IF NOT EXISTS public.data_periode_vektor (
    id SERIAL PRIMARY KEY,
    wadmkc TEXT NOT NULL REFERENCES public.kecamatan_pesawaran(wadmkc) ON DELETE CASCADE,
    tahun INTEGER NOT NULL CHECK (tahun >= 2015 AND tahun <= 2035),
    curah_hujan_mm NUMERIC(10, 2) NOT NULL,
    kasus_dbd INTEGER NOT NULL DEFAULT 0,
    kasus_malaria INTEGER NOT NULL DEFAULT 0,
    ctps_phbs_pct NUMERIC(6, 2) NOT NULL DEFAULT 80.0,
    sumber_data TEXT DEFAULT 'CHIRPS v3.0 & BPS/Dinkes Pesawaran',
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (wadmkc, tahun)
);

-- 3. Tabel Poligon Habitat Fisik Vektor (RBI BIG + 26 Tambak Telantar Digitasi Mandiri)
CREATE TABLE IF NOT EXISTS public.habitat_vektor (
    id SERIAL PRIMARY KEY,
    jenis_habitat TEXT NOT NULL,
    luas_ha NUMERIC(10, 3) DEFAULT 0,
    sumber TEXT DEFAULT 'RBI BIG 1:50.000 / Digitasi Mandiri IK-11',
    geom GEOMETRY(Geometry, 4326) NOT NULL
);

-- 4. Tabel Laporan / Survei Lapangan Titik Habitat & Jentik (CRUD Interaktif)
CREATE TABLE IF NOT EXISTS public.laporan_habitat (
    id SERIAL PRIMARY KEY,
    nama_lokasi TEXT NOT NULL,
    jenis_habitat TEXT NOT NULL,
    wadmkc TEXT,
    status_risiko TEXT NOT NULL DEFAULT 'Tinggi',
    catatan TEXT,
    latitude NUMERIC(10, 6) NOT NULL,
    longitude NUMERIC(10, 6) NOT NULL,
    geom GEOMETRY(Point, 4326),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger otomatis mengisi kolom geom PostGIS saat titik laporan ditambah/diubah
CREATE OR REPLACE FUNCTION public.set_laporan_geom()
RETURNS TRIGGER AS $$
BEGIN
    NEW.geom := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326);
    IF NEW.wadmkc IS NULL OR NEW.wadmkc = '' THEN
        SELECT k.wadmkc INTO NEW.wadmkc
        FROM public.kecamatan_pesawaran k
        WHERE ST_Contains(k.geom, NEW.geom)
        LIMIT 1;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_set_laporan_geom ON public.laporan_habitat;
CREATE TRIGGER trg_set_laporan_geom
BEFORE INSERT OR UPDATE ON public.laporan_habitat
FOR EACH ROW EXECUTE FUNCTION public.set_laporan_geom();

-- View GeoJSON Kecamatan siap konsumsi Frontend
CREATE OR REPLACE VIEW public.v_kecamatan_geojson AS
SELECT
    id,
    wadmkc,
    luas_km2,
    luas_papar_ha,
    jumlah_objek_habitat,
    luas_habitat_ha,
    penduduk_2025,
    kepadatan_2025,
    centroid_lon,
    centroid_lat,
    ST_AsGeoJSON(geom)::json AS geojson
FROM public.kecamatan_pesawaran;

-- View GeoJSON Habitat Vektor
CREATE OR REPLACE VIEW public.v_habitat_geojson AS
SELECT
    id,
    jenis_habitat,
    luas_ha,
    sumber,
    ST_AsGeoJSON(geom)::json AS geojson
FROM public.habitat_vektor;

-- Fungsi RPC Query Spasial PostGIS: Analisis Buffer / Radius & Point-in-Polygon
CREATE OR REPLACE FUNCTION public.analisis_radius_habitat(
    p_lon DOUBLE PRECISION,
    p_lat DOUBLE PRECISION,
    p_radius_m DOUBLE PRECISION DEFAULT 1000
)
RETURNS JSON AS $$
DECLARE
    pt_geog GEOGRAPHY;
    pt_geom GEOMETRY;
    kec_nama TEXT;
    jml_habitat INTEGER;
    total_luas_ha NUMERIC;
    jml_telantar INTEGER;
BEGIN
    pt_geom := ST_SetSRID(ST_MakePoint(p_lon, p_lat), 4326);
    pt_geog := pt_geom::geography;

    SELECT wadmkc INTO kec_nama
    FROM public.kecamatan_pesawaran
    WHERE ST_Contains(geom, pt_geom)
    LIMIT 1;

    SELECT
        COUNT(*),
        COALESCE(ROUND(SUM(luas_ha)::numeric, 2), 0),
        COUNT(*) FILTER (WHERE jenis_habitat ILIKE '%Telantar%' OR jenis_habitat ILIKE '%Terlantar%')
    INTO jml_habitat, total_luas_ha, jml_telantar
    FROM public.habitat_vektor
    WHERE ST_DWithin(geom::geography, pt_geog, p_radius_m);

    RETURN json_build_object(
        'kecamatan', COALESCE(kec_nama, 'Di luar batas Kabupaten Pesawaran'),
        'radius_m', p_radius_m,
        'jumlah_habitat_terdeteksi', jml_habitat,
        'jumlah_tambak_telantar', jml_telantar,
        'total_luas_habitat_ha', total_luas_ha
    );
END;
$$ LANGUAGE plpgsql STABLE;

-- Indeks Spasial PostGIS
CREATE INDEX IF NOT EXISTS idx_kec_geom ON public.kecamatan_pesawaran USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_hab_geom ON public.habitat_vektor USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_lap_geom ON public.laporan_habitat USING GIST (geom);

-- Kebijakan RLS (Row Level Security) agar WebGIS publik dapat membaca & melakukan CRUD
ALTER TABLE public.kecamatan_pesawaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_periode_vektor ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habitat_vektor ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.laporan_habitat ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_kec" ON public.kecamatan_pesawaran;
CREATE POLICY "public_read_kec" ON public.kecamatan_pesawaran FOR SELECT USING (true);

DROP POLICY IF EXISTS "public_all_periode" ON public.data_periode_vektor;
CREATE POLICY "public_all_periode" ON public.data_periode_vektor FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_hab" ON public.habitat_vektor;
CREATE POLICY "public_read_hab" ON public.habitat_vektor FOR SELECT USING (true);

DROP POLICY IF EXISTS "public_all_laporan" ON public.laporan_habitat;
CREATE POLICY "public_all_laporan" ON public.laporan_habitat FOR ALL USING (true) WITH CHECK (true);
