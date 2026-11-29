import { supabase, isSupabaseConfigured, SUPABASE_URL } from '../lib/supabase';

export interface StudentRecord {
  nim: string;
  nama: string;
  modul_1: number;
  modul_2: number;
  modul_3: number;
  modul_4: number;
  rata_rata: number;
  skor_sus: number | null;
  grade_sus: string | null;
  attempt_count?: number;
  hints_used?: number;
  duration_seconds?: number;
  last_submitted_code?: string;
  last_module_id?: string;
  updated_at: string;
}

export interface PublicLeaderboardRecord {
  nim_display: string;
  nama_display: string;
  modul_1: number;
  modul_2: number;
  modul_3: number;
  modul_4: number;
  rata_rata: number;
  skor_sus: number | null;
  grade_sus: string | null;
  updated_at: string;
  is_self?: boolean;
}

export interface SyncStatus {
  source: 'supabase' | 'localStorage';
  isConfigured: boolean;
  isConnected: boolean;
  lastError: string | null;
  errorCode: string | null;
  lastSyncedAt: string | null;
}

const LOCAL_STORAGE_KEY = 'pygrade_student_records';

const currentSyncStatus: SyncStatus = {
  source: 'localStorage',
  isConfigured: isSupabaseConfigured,
  isConnected: false,
  lastError: null,
  errorCode: null,
  lastSyncedAt: null,
};

export function getSyncStatus(): SyncStatus {
  return { ...currentSyncStatus };
}

export function getLocalRecords(): StudentRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalRecords(records: StudentRecord[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(records));
  } catch (e) {
    console.warn('Gagal menyimpan cache lokal student_records:', e);
  }
}

/**
 * Masking helper fallback untuk data offline/localStorage
 */
export function maskNimFallback(nim: string): string {
  if (nim.length >= 6) {
    return `${nim.slice(0, 3)}***${nim.slice(-2)}`;
  }
  return `${nim.slice(0, 1)}***`;
}

export function maskNameFallback(nama: string): string {
  const parts = nama.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].length > 3 ? `${parts[0].slice(0, 3)}***` : `${parts[0]}***`;
  }
  const first = parts[0];
  const firstMasked = first.length >= 3 ? first.slice(0, 3) : first;
  return `${firstMasked}***`;
}

/**
 * Mengambil data live leaderboard yang telah disamarkan (masked) langsung dari server
 * melalui RPC Function `get_public_leaderboard` (SECURITY DEFINER).
 */
export async function fetchPublicLeaderboard(currentNim?: string): Promise<{
  records: PublicLeaderboardRecord[];
  status: SyncStatus;
}> {
  if (!isSupabaseConfigured) {
    currentSyncStatus.source = 'localStorage';
    currentSyncStatus.lastError = 'Supabase belum dikonfigurasi.';
    const local = getLocalRecords();
    const masked: PublicLeaderboardRecord[] = local.map((r) => {
      const isSelf = Boolean(currentNim && r.nim === currentNim);
      return {
        nim_display: isSelf ? r.nim : maskNimFallback(r.nim),
        nama_display: isSelf ? r.nama : maskNameFallback(r.nama),
        modul_1: r.modul_1,
        modul_2: r.modul_2,
        modul_3: r.modul_3,
        modul_4: r.modul_4,
        rata_rata: r.rata_rata,
        skor_sus: r.skor_sus,
        grade_sus: r.grade_sus,
        updated_at: r.updated_at,
        is_self: isSelf,
      };
    });
    return { records: masked, status: { ...currentSyncStatus } };
  }

  try {
    const { data, error, status } = await supabase.rpc('get_public_leaderboard', {
      p_current_nim: currentNim || null,
    });

    if (error) {
      currentSyncStatus.lastError = error.message;
      currentSyncStatus.errorCode = error.code ?? String(status);
      currentSyncStatus.isConnected = false;
      currentSyncStatus.source = 'localStorage';

      // Fallback ke cache lokal jika RPC belum dibuat
      const local = getLocalRecords();
      const masked: PublicLeaderboardRecord[] = local.map((r) => {
        const isSelf = Boolean(currentNim && r.nim === currentNim);
        return {
          nim_display: isSelf ? r.nim : maskNimFallback(r.nim),
          nama_display: isSelf ? r.nama : maskNameFallback(r.nama),
          modul_1: r.modul_1,
          modul_2: r.modul_2,
          modul_3: r.modul_3,
          modul_4: r.modul_4,
          rata_rata: r.rata_rata,
          skor_sus: r.skor_sus,
          grade_sus: r.grade_sus,
          updated_at: r.updated_at,
          is_self: isSelf,
        };
      });

      return { records: masked, status: { ...currentSyncStatus } };
    }

    currentSyncStatus.lastError = null;
    currentSyncStatus.errorCode = null;
    currentSyncStatus.isConnected = true;
    currentSyncStatus.source = 'supabase';
    currentSyncStatus.lastSyncedAt = new Date().toISOString();

    return {
      records: (data ?? []) as PublicLeaderboardRecord[],
      status: { ...currentSyncStatus },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    currentSyncStatus.lastError = msg;
    currentSyncStatus.isConnected = false;
    currentSyncStatus.source = 'localStorage';

    const local = getLocalRecords();
    const masked: PublicLeaderboardRecord[] = local.map((r) => {
      const isSelf = Boolean(currentNim && r.nim === currentNim);
      return {
        nim_display: isSelf ? r.nim : maskNimFallback(r.nim),
        nama_display: isSelf ? r.nama : maskNameFallback(r.nama),
        modul_1: r.modul_1,
        modul_2: r.modul_2,
        modul_3: r.modul_3,
        modul_4: r.modul_4,
        rata_rata: r.rata_rata,
        skor_sus: r.skor_sus,
        grade_sus: r.grade_sus,
        updated_at: r.updated_at,
        is_self: isSelf,
      };
    });

    return { records: masked, status: { ...currentSyncStatus } };
  }
}

/**
 * Menguji koneksi langsung ke Supabase.
 */
export async function testSupabaseConnection(): Promise<{
  ok: boolean;
  message: string;
  code?: string;
  hint?: string;
}> {
  if (!isSupabaseConfigured) {
    return {
      ok: false,
      message: 'Klien Supabase belum dikonfigurasi (URL atau Anon Key kosong).',
    };
  }

  try {
    const { error } = await supabase.rpc('get_public_leaderboard', {
      p_current_nim: null,
    });

    if (error) {
      currentSyncStatus.lastError = error.message;
      currentSyncStatus.errorCode = error.code;
      currentSyncStatus.isConnected = false;
      return {
        ok: false,
        code: error.code,
        message: error.message,
        hint: error.hint || 'Pastikan skrip supabase_schema.sql telah dieksekusi di Supabase SQL Editor.',
      };
    }

    currentSyncStatus.isConnected = true;
    currentSyncStatus.lastError = null;
    currentSyncStatus.errorCode = null;
    return {
      ok: true,
      message: `Terhubung sukses ke Supabase (${SUPABASE_URL}) via RPC aman.`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    currentSyncStatus.lastError = msg;
    currentSyncStatus.isConnected = false;
    return {
      ok: false,
      message: `Error jaringan/koneksi: ${msg}`,
    };
  }
}

/**
 * Melakukan upsert data mahasiswa dengan validasi sisi server melalui RPC Function `submit_student_progress`.
 */
export async function upsertStudentRecord(
  record: Partial<StudentRecord> & { nim: string; nama?: string }
): Promise<StudentRecord> {
  const currentList = getLocalRecords();
  const existingIndex = currentList.findIndex((r) => r.nim === record.nim);
  const existing = existingIndex >= 0 ? currentList[existingIndex] : null;

  const m1 = record.modul_1 !== undefined ? record.modul_1 : (existing?.modul_1 ?? 0);
  const m2 = record.modul_2 !== undefined ? record.modul_2 : (existing?.modul_2 ?? 0);
  const m3 = record.modul_3 !== undefined ? record.modul_3 : (existing?.modul_3 ?? 0);
  const m4 = record.modul_4 !== undefined ? record.modul_4 : (existing?.modul_4 ?? 0);
  const rata_rata = Math.round((m1 + m2 + m3 + m4) / 4);

  const attempt_count =
    record.attempt_count !== undefined
      ? record.attempt_count
      : (existing?.attempt_count ?? 0);
  const hints_used =
    record.hints_used !== undefined
      ? record.hints_used
      : (existing?.hints_used ?? 0);
  const duration_seconds =
    record.duration_seconds !== undefined
      ? record.duration_seconds
      : (existing?.duration_seconds ?? 0);
  const last_submitted_code =
    record.last_submitted_code !== undefined
      ? record.last_submitted_code
      : (existing?.last_submitted_code ?? '');
  const last_module_id =
    record.last_module_id !== undefined
      ? record.last_module_id
      : (existing?.last_module_id ?? '');

  const updatedRecord: StudentRecord = {
    nim: record.nim,
    nama: record.nama ?? existing?.nama ?? 'Mahasiswa',
    modul_1: m1,
    modul_2: m2,
    modul_3: m3,
    modul_4: m4,
    rata_rata,
    skor_sus: record.skor_sus !== undefined ? record.skor_sus : (existing?.skor_sus ?? null),
    grade_sus: record.grade_sus !== undefined ? record.grade_sus : (existing?.grade_sus ?? null),
    attempt_count,
    hints_used,
    duration_seconds,
    last_submitted_code,
    last_module_id,
    updated_at: new Date().toISOString(),
  };

  // 1. Simpan cadangan ke localStorage browser
  if (existingIndex >= 0) {
    currentList[existingIndex] = updatedRecord;
  } else {
    currentList.unshift(updatedRecord);
  }
  saveLocalRecords(currentList);

  // 2. Simpan ke Supabase via RPC Function submit_student_progress
  if (!isSupabaseConfigured) {
    currentSyncStatus.source = 'localStorage';
    currentSyncStatus.lastError = 'Supabase tidak terkonfigurasi, data disimpan di localStorage.';
    return updatedRecord;
  }

  try {
    const { data, error, status } = await supabase.rpc('submit_student_progress', {
      p_nim: updatedRecord.nim,
      p_nama: updatedRecord.nama,
      p_modul_1: record.modul_1 !== undefined ? record.modul_1 : null,
      p_modul_2: record.modul_2 !== undefined ? record.modul_2 : null,
      p_modul_3: record.modul_3 !== undefined ? record.modul_3 : null,
      p_modul_4: record.modul_4 !== undefined ? record.modul_4 : null,
      p_skor_sus: record.skor_sus !== undefined ? record.skor_sus : null,
      p_grade_sus: record.grade_sus !== undefined ? record.grade_sus : null,
      p_attempt_count: record.attempt_count !== undefined ? record.attempt_count : null,
      p_hints_used: record.hints_used !== undefined ? record.hints_used : null,
      p_duration_seconds: record.duration_seconds !== undefined ? record.duration_seconds : null,
      p_last_submitted_code: record.last_submitted_code !== undefined ? record.last_submitted_code : null,
      p_last_module_id: record.last_module_id !== undefined ? record.last_module_id : null,
    });

    if (error) {
      currentSyncStatus.lastError = error.message;
      currentSyncStatus.errorCode = error.code ?? String(status);
      currentSyncStatus.isConnected = false;
      currentSyncStatus.source = 'localStorage';
      console.warn('[PyGrade Supabase submit_student_progress Fallback]:', error.message);
    } else {
      currentSyncStatus.lastError = null;
      currentSyncStatus.errorCode = null;
      currentSyncStatus.isConnected = true;
      currentSyncStatus.source = 'supabase';
      currentSyncStatus.lastSyncedAt = new Date().toISOString();
      if (data) {
        return data as StudentRecord;
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    currentSyncStatus.lastError = msg;
    currentSyncStatus.isConnected = false;
    currentSyncStatus.source = 'localStorage';
  }

  return updatedRecord;
}

/**
 * Mengambil seluruh data mahasiswa secara utuh untuk Dashboard Dosen
 * Memeriksa autentikasi Supabase atau RPC get_lecturer_records
 */
export async function fetchRecordsWithStatus(authSecret?: string): Promise<{
  records: StudentRecord[];
  status: SyncStatus;
}> {
  if (!isSupabaseConfigured) {
    currentSyncStatus.source = 'localStorage';
    currentSyncStatus.lastError = 'Supabase belum dikonfigurasi.';
    return { records: getLocalRecords(), status: { ...currentSyncStatus } };
  }

  try {
    // 1. Coba SELECT langsung (berhasil jika session Supabase Auth adalah authenticated)
    const { data: directData, error: directError, status: directStatus } = await supabase
      .from('student_records')
      .select('*')
      .order('updated_at', { ascending: false });

    if (!directError && directData) {
      currentSyncStatus.lastError = null;
      currentSyncStatus.errorCode = null;
      currentSyncStatus.isConnected = true;
      currentSyncStatus.source = 'supabase';
      currentSyncStatus.lastSyncedAt = new Date().toISOString();
      const records = directData as StudentRecord[];
      saveLocalRecords(records);
      return { records, status: { ...currentSyncStatus } };
    }

    // 2. Coba RPC get_lecturer_records jika otentikasi via secret
    const { data: rpcData, error: rpcError, status: rpcStatus } = await supabase.rpc(
      'get_lecturer_records',
      { p_auth_secret: authSecret || import.meta.env.VITE_DOSEN_PASSWORD || 'UTU2026' }
    );

    if (!rpcError && rpcData) {
      currentSyncStatus.lastError = null;
      currentSyncStatus.errorCode = null;
      currentSyncStatus.isConnected = true;
      currentSyncStatus.source = 'supabase';
      currentSyncStatus.lastSyncedAt = new Date().toISOString();
      const records = rpcData as StudentRecord[];
      saveLocalRecords(records);
      return { records, status: { ...currentSyncStatus } };
    }

    currentSyncStatus.lastError = rpcError?.message || directError?.message || 'Akses ditolak';
    currentSyncStatus.errorCode = rpcError?.code || directError?.code || String(rpcStatus || directStatus);
    currentSyncStatus.isConnected = false;
    currentSyncStatus.source = 'localStorage';

    return { records: getLocalRecords(), status: { ...currentSyncStatus } };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    currentSyncStatus.lastError = msg;
    currentSyncStatus.isConnected = false;
    currentSyncStatus.source = 'localStorage';
    return { records: getLocalRecords(), status: { ...currentSyncStatus } };
  }
}

export async function fetchAllRecords(): Promise<StudentRecord[]> {
  const result = await fetchRecordsWithStatus();
  return result.records;
}
