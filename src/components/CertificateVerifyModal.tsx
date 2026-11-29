import { useEffect } from 'react';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { verifyCertificateCode } from '../utils/certificateUtils';

interface CertificateVerifyModalProps {
  code: string | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenGrader?: () => void;
}

export function CertificateVerifyModal({
  code,
  isOpen,
  onClose,
  onOpenGrader,
}: CertificateVerifyModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !code) return null;

  const result = verifyCertificateCode(code);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081730]/85 p-3 sm:p-4 animate-overlay-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-enter flex flex-col w-full max-w-lg rounded-[1.5rem] bg-white shadow-2xl border border-[#e6e8ec] overflow-hidden">
        {/* Header */}
        <div
          className={`px-6 py-5 flex items-start justify-between gap-4 text-white shrink-0 ${
            result.isValid ? 'bg-[#0f2f63]' : 'bg-rose-900'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${
                result.isValid
                  ? 'bg-emerald-400/20 text-emerald-300 border-emerald-400/30'
                  : 'bg-rose-400/20 text-rose-300 border-rose-400/30'
              }`}
            >
              {result.isValid ? (
                <ShieldCheck className="h-5 w-5" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </span>
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[#8fb8f3]">
                Verifikasi Dokumen Digital
              </span>
              <h2 id="verify-modal-title" className="text-lg font-medium text-white">
                {result.isValid
                  ? 'Sertifikat Sah & Terverifikasi'
                  : 'Sertifikat Tidak Valid'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela verifikasi"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20 transition-colors shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {result.isValid ? (
            <>
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Dokumen Otentik Terdaftar di Sistem PyGrade UTU</span>
                </div>
                <p className="text-xs text-emerald-900/80 leading-relaxed">
                  Dokumen ini merupakan e-Sertifikat Penyelesaian Latihan Mandiri yang diterbitkan secara otomatis oleh sistem evaluasi daring berbasis CPython 3.11 WebAssembly Sandbox.
                </p>
              </div>

              <div className="space-y-3 divide-y divide-gray-100 text-xs sm:text-sm">
                <div className="flex justify-between py-2">
                  <span className="text-gray-500">Kode Registrasi Unik</span>
                  <span className="font-mono font-bold text-[#0f2f63]">
                    {result.code}
                  </span>
                </div>

                <div className="flex justify-between py-2">
                  <span className="text-gray-500">Jenis Dokumen</span>
                  <span className="font-medium text-right text-gray-800">
                    Sertifikat Penyelesaian Latihan Mandiri
                  </span>
                </div>

                <div className="flex justify-between py-2">
                  <span className="text-gray-500">Platform Evaluator</span>
                  <span className="font-medium text-right text-[#2563c9]">
                    PyGrade UTU (CPython 3.11 Sandbox)
                  </span>
                </div>

                <div className="flex justify-between py-2">
                  <span className="text-gray-500">Identitas Pemilik</span>
                  <span className="font-mono font-medium text-gray-800">
                    NIM: ***{result.nimSuffix}
                  </span>
                </div>

                <div className="flex justify-between py-2">
                  <span className="text-gray-500">Nilai Rata-Rata Akhir</span>
                  <span className="font-mono font-bold text-emerald-700">
                    {result.score} / 100
                  </span>
                </div>

                <div className="flex justify-between py-2">
                  <span className="text-gray-500">Status Kelulusan</span>
                  <span className="font-semibold text-emerald-700">
                    LULUS SEMUA MODUL
                  </span>
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-xl bg-[#0f2f63] py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-[#194285] transition-colors cursor-pointer"
                >
                  Tutup
                </button>
                {onOpenGrader && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenGrader();
                    }}
                    className="flex-1 rounded-xl bg-[#2563c9] py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-[#1d52ad] transition-colors cursor-pointer"
                  >
                    Buka Editor Praktikum
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 space-y-2">
                <p className="text-xs text-rose-900 leading-relaxed">
                  Kode registrasi <code className="font-mono bg-white px-1 py-0.5 rounded border border-rose-200">{code}</code> tidak cocok dengan format autentik sistem evaluasi mandiri PyGrade UTU.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl bg-[#0f2f63] py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-[#194285] transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
