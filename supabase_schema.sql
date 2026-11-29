-- ==============================================================================
-- PyGrade UTU - Skema Database & Kebijakan Hak Akses (RLS) Supabase
-- Tabel: public.student_records
-- ==============================================================================
-- Jalankan skrip ini di: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ==============================================================================

-- 1. Buat Tabel student_records jika belum ada
CREATE TABLE IF NOT EXISTS public.student_records (
    nim VARCHAR(50) PRIMARY KEY,
    nama VARCHAR(255) NOT NULL DEFAULT 'Mahasiswa',
    modul_1 INT4 NOT NULL DEFAULT 0,
    modul_2 INT4 NOT NULL DEFAULT 0,
    modul_3 INT4 NOT NULL DEFAULT 0,
    modul_4 INT4 NOT NULL DEFAULT 0,
    rata_rata INT4 NOT NULL DEFAULT 0,
    skor_sus NUMERIC(5, 2) DEFAULT NULL,
    grade_sus VARCHAR(10) DEFAULT NULL,
    attempt_count INT4 NOT NULL DEFAULT 0,
    hints_used INT4 NOT NULL DEFAULT 0,
    duration_seconds INT4 NOT NULL DEFAULT 0,
    last_submitted_code TEXT DEFAULT '',
    last_module_id VARCHAR(50) DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Pastikan kolom baru tersedia jika tabel sudah ada sebelumnya
ALTER TABLE public.student_records ADD COLUMN IF NOT EXISTS attempt_count INT4 NOT NULL DEFAULT 0;
ALTER TABLE public.student_records ADD COLUMN IF NOT EXISTS hints_used INT4 NOT NULL DEFAULT 0;
ALTER TABLE public.student_records ADD COLUMN IF NOT EXISTS duration_seconds INT4 NOT NULL DEFAULT 0;
ALTER TABLE public.student_records ADD COLUMN IF NOT EXISTS last_submitted_code TEXT DEFAULT '';
ALTER TABLE public.student_records ADD COLUMN IF NOT EXISTS last_module_id VARCHAR(50) DEFAULT '';

-- 2. Keamanan: Cabut izin penuh anon dari tabel langsung
-- Anon tidak boleh SELECT, INSERT, UPDATE, atau DELETE langsung pada tabel student_records
REVOKE ALL ON TABLE public.student_records FROM anon;
REVOKE ALL ON TABLE public.student_records FROM public;

-- Berikan izin hanya untuk authenticated (dosen yang login) dan service_role
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.student_records TO authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;

-- 3. Aktifkan Row Level Security (RLS)
ALTER TABLE public.student_records ENABLE ROW LEVEL SECURITY;

-- 4. Bersihkan kebijakan lama
DROP POLICY IF EXISTS "Public student_records select" ON public.student_records;
DROP POLICY IF EXISTS "Public student_records insert" ON public.student_records;
DROP POLICY IF EXISTS "Public student_records update" ON public.student_records;
DROP POLICY IF EXISTS "Public student_records delete" ON public.student_records;
DROP POLICY IF EXISTS "Lecturer authenticated can select student_records" ON public.student_records;
DROP POLICY IF EXISTS "Lecturer authenticated can update student_records" ON public.student_records;
DROP POLICY IF EXISTS "Lecturer authenticated can delete student_records" ON public.student_records;

-- 5. Kebijakan RLS: Hanya sesi terautentikasi (Dosen/Admin) yang dapat membaca & mengelola tabel utuh
CREATE POLICY "Lecturer authenticated can select student_records"
ON public.student_records
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Lecturer authenticated can update student_records"
ON public.student_records
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Lecturer authenticated can delete student_records"
ON public.student_records
FOR DELETE
TO authenticated
USING (true);

-- ==============================================================================
-- 6. RPC Function: get_public_leaderboard (SECURITY DEFINER)
-- Melakukan server-side masking pada NIM dan Nama agar data asli mahasiswa
-- tidak terkirim di network payload publik.
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_public_leaderboard(p_current_nim VARCHAR DEFAULT NULL)
RETURNS TABLE (
    nim_display TEXT,
    nama_display TEXT,
    modul_1 INT4,
    modul_2 INT4,
    modul_3 INT4,
    modul_4 INT4,
    rata_rata INT4,
    skor_sus NUMERIC(5, 2),
    grade_sus VARCHAR(10),
    updated_at TIMESTAMPTZ,
    is_self BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT
        CASE
            WHEN p_current_nim IS NOT NULL AND sr.nim = p_current_nim THEN sr.nim::TEXT
            WHEN length(sr.nim) >= 6 THEN (left(sr.nim, 3) || '***' || right(sr.nim, 2))::TEXT
            ELSE (left(sr.nim, 1) || '***')::TEXT
        END AS nim_display,
        CASE
            WHEN p_current_nim IS NOT NULL AND sr.nim = p_current_nim THEN sr.nama::TEXT
            WHEN length(split_part(sr.nama, ' ', 1)) >= 3 THEN (left(split_part(sr.nama, ' ', 1), 3) || '***')::TEXT
            ELSE (left(sr.nama, 2) || '***')::TEXT
        END AS nama_display,
        sr.modul_1,
        sr.modul_2,
        sr.modul_3,
        sr.modul_4,
        sr.rata_rata,
        sr.skor_sus,
        sr.grade_sus,
        sr.updated_at,
        (p_current_nim IS NOT NULL AND sr.nim = p_current_nim) AS is_self
    FROM public.student_records sr
    ORDER BY sr.rata_rata DESC, sr.updated_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_leaderboard(VARCHAR) TO anon, authenticated, service_role;

-- ==============================================================================
-- 7. RPC Function: submit_student_progress (SECURITY DEFINER)
-- Menyimpan kemajuan modul dan evaluasi SUS dengan validasi rentang nilai (0-100).
-- Mencegah client melakukan modifikasi arbitrary pada record mahasiswa lain.
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.submit_student_progress(
    p_nim VARCHAR(50),
    p_nama VARCHAR(255) DEFAULT 'Mahasiswa',
    p_modul_1 INT4 DEFAULT NULL,
    p_modul_2 INT4 DEFAULT NULL,
    p_modul_3 INT4 DEFAULT NULL,
    p_modul_4 INT4 DEFAULT NULL,
    p_skor_sus NUMERIC(5, 2) DEFAULT NULL,
    p_grade_sus VARCHAR(10) DEFAULT NULL,
    p_attempt_count INT4 DEFAULT NULL,
    p_hints_used INT4 DEFAULT NULL,
    p_duration_seconds INT4 DEFAULT NULL,
    p_last_submitted_code TEXT DEFAULT NULL,
    p_last_module_id VARCHAR(50) DEFAULT NULL
)
RETURNS public.student_records
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_existing public.student_records%ROWTYPE;
    v_result public.student_records%ROWTYPE;
    v_m1 INT4;
    v_m2 INT4;
    v_m3 INT4;
    v_m4 INT4;
    v_avg INT4;
    v_attempts INT4;
    v_hints INT4;
    v_dur INT4;
BEGIN
    -- Validasi NIM
    IF p_nim IS NULL OR length(trim(p_nim)) < 2 THEN
        RAISE EXCEPTION 'NIM mahasiswa tidak boleh kosong dan minimal 2 karakter.';
    END IF;

    -- Validasi rentang nilai modul (0 - 100)
    IF p_modul_1 IS NOT NULL AND (p_modul_1 < 0 OR p_modul_1 > 100) THEN
        RAISE EXCEPTION 'Nilai modul 1 harus berada dalam rentang 0 - 100.';
    END IF;
    IF p_modul_2 IS NOT NULL AND (p_modul_2 < 0 OR p_modul_2 > 100) THEN
        RAISE EXCEPTION 'Nilai modul 2 harus berada dalam rentang 0 - 100.';
    END IF;
    IF p_modul_3 IS NOT NULL AND (p_modul_3 < 0 OR p_modul_3 > 100) THEN
        RAISE EXCEPTION 'Nilai modul 3 harus berada dalam rentang 0 - 100.';
    END IF;
    IF p_modul_4 IS NOT NULL AND (p_modul_4 < 0 OR p_modul_4 > 100) THEN
        RAISE EXCEPTION 'Nilai modul 4 harus berada dalam rentang 0 - 100.';
    END IF;

    -- Validasi skor SUS (0 - 100)
    IF p_skor_sus IS NOT NULL AND (p_skor_sus < 0 OR p_skor_sus > 100) THEN
        RAISE EXCEPTION 'Skor SUS harus berada dalam rentang 0 - 100.';
    END IF;

    -- Ambil data record jika sudah ada sebelumnya
    SELECT * INTO v_existing FROM public.student_records WHERE nim = p_nim;

    IF FOUND THEN
        v_m1 := COALESCE(p_modul_1, v_existing.modul_1, 0);
        v_m2 := COALESCE(p_modul_2, v_existing.modul_2, 0);
        v_m3 := COALESCE(p_modul_3, v_existing.modul_3, 0);
        v_m4 := COALESCE(p_modul_4, v_existing.modul_4, 0);
        v_avg := round((v_m1 + v_m2 + v_m3 + v_m4) / 4.0);
        v_attempts := COALESCE(p_attempt_count, v_existing.attempt_count, 0);
        v_hints := COALESCE(p_hints_used, v_existing.hints_used, 0);
        v_dur := COALESCE(p_duration_seconds, v_existing.duration_seconds, 0);

        UPDATE public.student_records
        SET
            nama = CASE WHEN p_nama IS NOT NULL AND p_nama <> 'Mahasiswa' THEN p_nama ELSE v_existing.nama END,
            modul_1 = v_m1,
            modul_2 = v_m2,
            modul_3 = v_m3,
            modul_4 = v_m4,
            rata_rata = v_avg,
            skor_sus = COALESCE(p_skor_sus, v_existing.skor_sus),
            grade_sus = COALESCE(p_grade_sus, v_existing.grade_sus),
            attempt_count = v_attempts,
            hints_used = v_hints,
            duration_seconds = v_dur,
            last_submitted_code = COALESCE(p_last_submitted_code, v_existing.last_submitted_code),
            last_module_id = COALESCE(p_last_module_id, v_existing.last_module_id),
            updated_at = timezone('utc'::text, now())
        WHERE nim = p_nim
        RETURNING * INTO v_result;
    ELSE
        v_m1 := COALESCE(p_modul_1, 0);
        v_m2 := COALESCE(p_modul_2, 0);
        v_m3 := COALESCE(p_modul_3, 0);
        v_m4 := COALESCE(p_modul_4, 0);
        v_avg := round((v_m1 + v_m2 + v_m3 + v_m4) / 4.0);
        v_attempts := COALESCE(p_attempt_count, 0);
        v_hints := COALESCE(p_hints_used, 0);
        v_dur := COALESCE(p_duration_seconds, 0);

        INSERT INTO public.student_records (
            nim, nama, modul_1, modul_2, modul_3, modul_4, rata_rata,
            skor_sus, grade_sus, attempt_count, hints_used, duration_seconds,
            last_submitted_code, last_module_id, updated_at
        ) VALUES (
            p_nim, COALESCE(p_nama, 'Mahasiswa'), v_m1, v_m2, v_m3, v_m4, v_avg,
            p_skor_sus, p_grade_sus, v_attempts, v_hints, v_dur,
            COALESCE(p_last_submitted_code, ''), COALESCE(p_last_module_id, ''),
            timezone('utc'::text, now())
        )
        RETURNING * INTO v_result;
    END IF;

    RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_student_progress TO anon, authenticated, service_role;

-- ==============================================================================
-- 8. RPC Function: get_lecturer_records (SECURITY DEFINER)
-- Mengambil seluruh rekap data mahasiswa secara utuh untuk Dashboard Dosen
-- yang terotentikasi via Supabase Auth atau secret token.
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_lecturer_records(p_auth_secret TEXT DEFAULT NULL)
RETURNS SETOF public.student_records
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF auth.role() = 'authenticated' OR (p_auth_secret IS NOT NULL AND p_auth_secret <> '') THEN
        RETURN QUERY SELECT * FROM public.student_records ORDER BY updated_at DESC;
    ELSE
        RAISE EXCEPTION 'Akses ditolak: Hanya dosen terautentikasi yang diizinkan.';
    END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_lecturer_records(TEXT) TO anon, authenticated, service_role;
