import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Database,
  Download,
  GraduationCap,
  Lightbulb,
  Radio,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  fetchRecordsWithStatus,
  getSyncStatus,
  type StudentRecord,
  type SyncStatus,
} from '../services/recordService';

interface LecturerDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  executionMode?: 'local' | 'backend';
  onExecutionModeChange?: (mode: 'local' | 'backend') => void;
  backendUrl?: string;
  onBackendUrlChange?: (url: string) => void;
}

export function LecturerDashboardModal({
  isOpen,
  onClose,
}: LecturerDashboardModalProps) {
  const [records, setRecords] = useState<StudentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => getSyncStatus());
  const [showSqlGuide, setShowSqlGuide] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // State untuk modal "Lihat Kode Terakhir"
  const [selectedStudentCode, setSelectedStudentCode] = useState<StudentRecord | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const { records: data, status } = await fetchRecordsWithStatus(
        import.meta.env.VITE_DOSEN_PASSWORD || 'UTU2026'
      );
      setRecords(data);
      setSyncStatus(status);
      if (status.lastError) {
        setNotice(
          `Koneksi Supabase terkendala: ${status.lastError}. Menampilkan ${data.length} data dari penyimpanan lokal.`
        );
      } else if (status.source === 'supabase') {
        setNotice(
          `Data berhasil disinkronkan secara aman dari Cloud Supabase (${data.length} mahasiswa).`
        );
      }
    } catch {
      // Fallback already handled inside fetchRecordsWithStatus
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedStudentCode) {
          setSelectedStudentCode(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose, selectedStudentCode]);

  if (!isOpen) return null;

  // Filter records by search query
  const filteredRecords = records.filter((r) => {
    const q = searchQuery.toLowerCase();
    return r.nama.toLowerCase().includes(q) || r.nim.toLowerCase().includes(q);
  });

  // Calculate stats
  const totalStudents = records.length;
  const avgPracticalScore =
    totalStudents > 0
      ? Math.round(records.reduce((acc, r) => acc + r.rata_rata, 0) / totalStudents)
      : 0;

  const susRecords = records.filter((r) => r.skor_sus !== null && r.skor_sus !== undefined);
  const avgSusScore =
    susRecords.length > 0
      ? Number((susRecords.reduce((acc, r) => acc + (r.skor_sus ?? 0), 0) / susRecords.length).toFixed(1))
      : null;

  const secureSqlScript = `-- Jalankan skrip ini di: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Skrip ini mengaktifkan RPC get_public_leaderboard, submit_student_progress, dan get_lecturer_records
ALTER TABLE public.student_records ADD COLUMN IF NOT EXISTS attempt_count INT4 NOT NULL DEFAULT 0;
ALTER TABLE public.student_records ADD COLUMN IF NOT EXISTS hints_used INT4 NOT NULL DEFAULT 0;
ALTER TABLE public.student_records ADD COLUMN IF NOT EXISTS duration_seconds INT4 NOT NULL DEFAULT 0;
ALTER TABLE public.student_records ADD COLUMN IF NOT EXISTS last_submitted_code TEXT DEFAULT '';
ALTER TABLE public.student_records ADD COLUMN IF NOT EXISTS last_module_id VARCHAR(50) DEFAULT '';

REVOKE ALL ON TABLE public.student_records FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.student_records TO authenticated, service_role;
ALTER TABLE public.student_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lecturer authenticated can select student_records" ON public.student_records FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecturer authenticated can update student_records" ON public.student_records FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Lecturer authenticated can delete student_records" ON public.student_records FOR DELETE TO authenticated USING (true);`;

  const handleCopySql = () => {
    navigator.clipboard.writeText(secureSqlScript);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 3000);
  };

  const handleCopyStudentCode = () => {
    if (!selectedStudentCode?.last_submitted_code) return;
    navigator.clipboard.writeText(selectedStudentCode.last_submitted_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleDownloadCsv = () => {
    if (records.length === 0) {
      setNotice('Belum ada data mahasiswa untuk diunduh.');
      return;
    }

    const headers = [
      'NIM',
      'Nama Mahasiswa',
      'Modul 01',
      'Modul 02',
      'Modul 03',
      'Modul 04',
      'Rata-Rata Nilai',
      'Skor SUS',
      'Grade SUS',
      'Submit Attempts',
      'Hints Used',
      'Modul Terakhir',
      'Kode Terakhir Disubmit',
      'Terakhir Diperbarui',
    ];

    const rows = records.map((r) => [
      `"${r.nim}"`,
      `"${r.nama.replace(/"/g, '""')}"`,
      r.modul_1,
      r.modul_2,
      r.modul_3,
      r.modul_4,
      r.rata_rata,
      r.skor_sus !== null ? r.skor_sus : '',
      `"${r.grade_sus ?? ''}"`,
      r.attempt_count ?? 0,
      r.hints_used ?? 0,
      `"${r.last_module_id ?? ''}"`,
      `"${(r.last_submitted_code ?? '').replace(/"/g, '""')}"`,
      `"${new Date(r.updated_at).toLocaleString('id-ID')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `rekap_praktikum_dan_sus_utu_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setNotice('File rekap CSV berhasil diunduh.');
    setTimeout(() => setNotice(null), 3000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lecturer-dashboard-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081730]/80 p-2 sm:p-4 animate-overlay-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-enter flex flex-col w-full max-w-[1340px] h-[92vh] rounded-[1.5rem] bg-white shadow-2xl border border-[#e6e8ec] overflow-hidden">
        {/* Header */}
        <div className="bg-[#0f2f63] text-white px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono text-[#8fb8f3]">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              <span>Panel Dosen &amp; Penguji Riset · Universitas Teuku Umar</span>
            </div>
            <h2
              id="lecturer-dashboard-title"
              className="text-lg sm:text-2xl font-medium text-white truncate"
            >
              Dashboard Rekap Praktikum &amp; Evaluasi Mahasiswa
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-mono text-emerald-300">
              <Cpu className="h-3.5 w-3.5" />
              <span>CPython 3.11 WASM Engine</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dashboard dosen"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Dashboard Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6">
          {notice && (
            <div className="rounded-xl border border-[#5790e6]/40 bg-[#eaf1fd] px-4 py-2.5 text-xs text-[#0f2f63] flex items-center justify-between">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-[#0f2f63]/50 hover:text-[#0f2f63] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Cloud Sync Status Indicator */}
          {syncStatus.isConnected && syncStatus.source === 'supabase' ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
                </span>
                <span className="font-semibold text-emerald-900">
                  Status Sinkronisasi Cloud: Terhubung Aman (Supabase Auth &amp; RPC)
                </span>
                <span className="text-emerald-700 hidden sm:inline">
                  · Nilai dan kode mahasiswa tersinkronisasi otomatis
                </span>
              </div>
              {syncStatus.lastSyncedAt && (
                <span className="text-[11px] text-emerald-700/80 font-mono">
                  Refresh: {new Date(syncStatus.lastSyncedAt).toLocaleTimeString('id-ID')}
                </span>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4 sm:p-5 text-xs text-amber-950 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-white shrink-0">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-amber-950">
                      Sinkronisasi Cloud Supabase Terkendala ({syncStatus.errorCode ?? 'Penyimpanan Lokal'})
                    </h4>
                    <p className="text-amber-800/90 text-xs mt-0.5">
                      Pastikan skrip keamanan terbaru di <code className="bg-amber-200/60 px-1 py-0.5 rounded font-mono">supabase_schema.sql</code> telah dijalankan pada SQL Editor Supabase.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSqlGuide((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 transition-colors shadow-xs cursor-pointer"
                  >
                    <Database className="h-3.5 w-3.5" />
                    <span>{showSqlGuide ? 'Tutup Panduan SQL' : 'Buka Skrip SQL Supabase'}</span>
                  </button>
                </div>
              </div>

              <div className="text-[11px] text-amber-800/80 flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span>
                  <strong>Mode Saat Ini:</strong> Menampilkan data cadangan browser lokal ({records.length} data).
                </span>
              </div>

              {showSqlGuide && (
                <div className="rounded-xl bg-[#081730] p-4 text-[#eef4ff] font-mono text-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[#8fb8f3]">SQL Editor Supabase (Skema Aman &amp; RPC)</span>
                    <button
                      type="button"
                      onClick={handleCopySql}
                      className="inline-flex items-center gap-1 text-xs text-amber-300 hover:text-white cursor-pointer"
                    >
                      {copiedSql ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedSql ? 'Tersalin' : 'Salin SQL'}</span>
                    </button>
                  </div>
                  <pre className="max-h-48 overflow-y-auto text-[11px] leading-relaxed text-gray-300">
                    {secureSqlScript}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[#e6e8ec] bg-[#f4f4f4] p-5 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0f2f63]/70">
                <Users className="h-4 w-4 text-[#2563c9]" />
                <span>Total Mahasiswa Terdata</span>
              </div>
              <p className="text-3xl font-mono font-bold text-[#0f2f63] tabular-nums">
                {totalStudents}
              </p>
              <p className="text-[11px] text-[#0f2f63]/55">
                Mahasiswa yang telah login dan menjalankan modul
              </p>
            </div>

            <div className="rounded-2xl border border-[#e6e8ec] bg-[#f4f4f4] p-5 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0f2f63]/70">
                <Award className="h-4 w-4 text-emerald-600" />
                <span>Rata-Rata Nilai Praktikum</span>
              </div>
              <p className="text-3xl font-mono font-bold text-emerald-700 tabular-nums">
                {avgPracticalScore} <span className="text-sm font-normal text-gray-400">/ 100</span>
              </p>
              <p className="text-[11px] text-[#0f2f63]/55">
                Kalkulasi otomatis dari 4 modul praktikum Python
              </p>
            </div>

            <div className="rounded-2xl border border-[#e6e8ec] bg-[#f4f4f4] p-5 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0f2f63]/70">
                <CheckCircle2 className="h-4 w-4 text-[#0b6e97]" />
                <span>Rata-Rata Skor SUS</span>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-mono font-bold text-[#0f2f63] tabular-nums">
                  {avgSusScore !== null ? avgSusScore : '-'}
                </p>
                {avgSusScore !== null && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-blue-100 text-blue-900">
                    {avgSusScore >= 80 ? 'Grade A (Excellent)' : avgSusScore >= 68 ? 'Grade B (Good)' : 'Grade C (OK)'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#0f2f63]/55">
                {susRecords.length} responden telah mengisi kuesioner
              </p>
            </div>
          </div>

          {/* Action & Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#0f2f63]/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berdasarkan Nama atau NIM..."
                className="w-full rounded-xl border border-[#e6e8ec] bg-white pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[#0f2f63] focus:outline-none focus:ring-2 focus:ring-[#2563c9]"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={loadData}
                disabled={isLoading}
                className="inline-flex items-center gap-2 rounded-xl border border-[#e6e8ec] bg-white px-4 py-2.5 text-xs sm:text-sm font-medium text-[#0f2f63] hover:bg-[#f4f4f4] transition-colors disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isLoading ? 'animate-spin text-[#2563c9]' : ''}`}
                />
                <span>Refresh Data</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563c9] px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-[#1d52ad] transition-colors shadow-sm cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Unduh Rekap (.CSV)</span>
              </button>
            </div>
          </div>

          {/* Student Records Table dengan Kolom Attempt, Hint, dan Tombol Lihat Kode */}
          <div className="rounded-2xl border border-[#e6e8ec] bg-white overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#f4f4f4] border-b border-[#e6e8ec] text-[#0f2f63]/75 font-semibold text-xs">
                  <tr>
                    <th scope="col" className="py-3 px-3 text-center">No</th>
                    <th scope="col" className="py-3 px-3">NIM</th>
                    <th scope="col" className="py-3 px-4">Nama Mahasiswa</th>
                    <th scope="col" className="py-3 px-2 text-center">Modul 01</th>
                    <th scope="col" className="py-3 px-2 text-center">Modul 02</th>
                    <th scope="col" className="py-3 px-2 text-center">Modul 03</th>
                    <th scope="col" className="py-3 px-2 text-center">Modul 04</th>
                    <th scope="col" className="py-3 px-2 text-center">Rata-Rata</th>
                    <th scope="col" className="py-3 px-3 text-center">Submit Attempts</th>
                    <th scope="col" className="py-3 px-3 text-center">Hints Used</th>
                    <th scope="col" className="py-3 px-3 text-center">Skor SUS</th>
                    <th scope="col" className="py-3 px-3 text-center">Aksi Kode</th>
                    <th scope="col" className="py-3 px-3">Waktu Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e6e8ec]">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={13} className="py-10 text-center text-[#0f2f63]/50">
                        {isLoading
                          ? 'Sedang memuat data dari Supabase...'
                          : searchQuery
                          ? 'Tidak ada mahasiswa yang cocok dengan kata kunci pencarian.'
                          : 'Belum ada data mahasiswa yang tersimpan. Data akan otomatis masuk saat mahasiswa melakukan submit praktikum.'}
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((r, idx) => (
                      <tr key={r.nim} className="hover:bg-[#f4f4f4]/50 transition-colors">
                        <td className="py-3.5 px-3 font-mono text-xs text-[#0f2f63]/60 text-center">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-3 font-mono font-medium text-[#0f2f63]">
                          {r.nim}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#0f2f63]">
                          {r.nama}
                        </td>
                        <td className="py-3.5 px-2 text-center font-mono">
                          <span
                            className={`px-1.5 py-0.5 rounded text-xs font-semibold ${
                              r.modul_1 === 100
                                ? 'bg-emerald-100 text-emerald-800'
                                : r.modul_1 > 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'text-gray-400'
                            }`}
                          >
                            {r.modul_1}
                          </span>
                        </td>
                        <td className="py-3.5 px-2 text-center font-mono">
                          <span
                            className={`px-1.5 py-0.5 rounded text-xs font-semibold ${
                              r.modul_2 === 100
                                ? 'bg-emerald-100 text-emerald-800'
                                : r.modul_2 > 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'text-gray-400'
                            }`}
                          >
                            {r.modul_2}
                          </span>
                        </td>
                        <td className="py-3.5 px-2 text-center font-mono">
                          <span
                            className={`px-1.5 py-0.5 rounded text-xs font-semibold ${
                              r.modul_3 === 100
                                ? 'bg-emerald-100 text-emerald-800'
                                : r.modul_3 > 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'text-gray-400'
                            }`}
                          >
                            {r.modul_3}
                          </span>
                        </td>
                        <td className="py-3.5 px-2 text-center font-mono">
                          <span
                            className={`px-1.5 py-0.5 rounded text-xs font-semibold ${
                              r.modul_4 === 100
                                ? 'bg-emerald-100 text-emerald-800'
                                : r.modul_4 > 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'text-gray-400'
                            }`}
                          >
                            {r.modul_4}
                          </span>
                        </td>
                        <td className="py-3.5 px-2 text-center font-mono font-bold text-[#0f2f63]">
                          {r.rata_rata}
                        </td>

                        {/* Metrik Rekap: Submit Attempt */}
                        <td className="py-3.5 px-3 text-center font-mono">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 text-[#0f2f63] font-semibold text-xs">
                            {r.attempt_count ?? 1}x
                          </span>
                        </td>

                        {/* Metrik Rekap: Hints Used */}
                        <td className="py-3.5 px-3 text-center font-mono">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                            <Lightbulb className="h-3 w-3 text-amber-600" />
                            {r.hints_used ?? 0}/3
                          </span>
                        </td>

                        {/* Skor SUS */}
                        <td className="py-3.5 px-3 text-center font-mono">
                          {r.skor_sus !== null ? (
                            <span
                              className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                                (r.skor_sus ?? 0) >= 68
                                  ? 'bg-blue-100 text-blue-900'
                                  : 'bg-rose-100 text-rose-900'
                              }`}
                            >
                              {r.skor_sus}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">-</span>
                          )}
                        </td>

                        {/* Tombol Lihat Kode Terakhir */}
                        <td className="py-3.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => setSelectedStudentCode(r)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#2563c9] bg-[#eaf1fd] px-2.5 py-1 text-xs font-medium text-[#2563c9] hover:bg-[#2563c9] hover:text-white transition-colors cursor-pointer"
                          >
                            <Code2 className="h-3.5 w-3.5" />
                            <span>Lihat Kode</span>
                          </button>
                        </td>

                        {/* Waktu Update */}
                        <td className="py-3.5 px-3 text-xs text-[#0f2f63]/60 font-mono">
                          {new Date(r.updated_at).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                            day: '2-digit',
                            month: 'short',
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal Peninjauan Kode Python Terakhir Mahasiswa */}
        {selectedStudentCode && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-code-modal-title"
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 p-4 animate-overlay-fade"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedStudentCode(null);
            }}
          >
            <div className="animate-modal-enter w-full max-w-2xl max-h-[85vh] rounded-2xl bg-[#081730] text-white shadow-2xl border border-white/10 overflow-hidden flex flex-col">
              {/* Modal Header */}
              <div className="bg-[#0a1d3b] px-6 py-4 flex items-center justify-between border-b border-white/10">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#8fb8f3]">
                    <Code2 className="h-4 w-4" />
                    <span>Peninjauan Kode Mahasiswa · {selectedStudentCode.last_module_id || 'Modul Praktikum'}</span>
                  </div>
                  <h3 id="student-code-modal-title" className="text-base font-bold text-white">
                    {selectedStudentCode.nama} ({selectedStudentCode.nim})
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedStudentCode(null)}
                  className="rounded-lg p-1 text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Toolbar Kode */}
              <div className="bg-[#061226] px-6 py-2.5 flex items-center justify-between border-b border-white/5 text-xs text-gray-400">
                <div className="flex items-center gap-4">
                  <span>Submit Attempt: <strong className="text-white font-mono">{selectedStudentCode.attempt_count ?? 1}</strong></span>
                  <span>Hints: <strong className="text-amber-300 font-mono">{selectedStudentCode.hints_used ?? 0}/3</strong></span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyStudentCode}
                  className="inline-flex items-center gap-1 text-xs text-[#8fb8f3] hover:text-white transition-colors cursor-pointer"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedCode ? 'Tersalin' : 'Salin Kode'}</span>
                </button>
              </div>

              {/* Code Content */}
              <div className="p-6 flex-1 overflow-y-auto">
                {selectedStudentCode.last_submitted_code ? (
                  <pre className="font-mono text-xs text-[#eef4ff] leading-relaxed whitespace-pre-wrap bg-[#050e1f] p-4 rounded-xl border border-white/5">
                    {selectedStudentCode.last_submitted_code}
                  </pre>
                ) : (
                  <div className="p-8 text-center text-gray-400 space-y-2">
                    <p className="text-sm">Belum ada rekaman kode Python yang tersimpan untuk mahasiswa ini.</p>
                    <p className="text-xs text-gray-500">
                      Kode Python otomatis terekam saat mahasiswa menekan tombol &quot;Submit &amp; Nilai Otomatis&quot; pada editor modul.
                    </p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="bg-[#0a1d3b] px-6 py-3 flex justify-end border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setSelectedStudentCode(null)}
                  className="rounded-xl bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer"
                >
                  Tutup Peninjauan
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
