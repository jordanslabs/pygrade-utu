import { useEffect, useId, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Printer,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AuthUser } from '../services/authService';
import type { Problem } from '../data/problems';
import { generateCertificateCode } from '../utils/certificateUtils';
import { generateQRMatrix, drawQRToCanvas } from '../utils/qrCode';

interface CertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUser | null;
  problems: Problem[];
  solvedScores: Record<string, number>;
}

export function CertificateModal({
  isOpen,
  onClose,
  user,
  problems,
  solvedScores,
}: CertificateModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [logoImage, setLogoImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    let isMounted = true;
    const image = new Image();
    image.onload = () => {
      if (isMounted) setLogoImage(image);
    };
    image.onerror = () => {
      console.error('Gagal memuat logo Universitas Teuku Umar untuk sertifikat.');
    };
    image.src = '/logo-utu.jpg';

    return () => {
      isMounted = false;
    };
  }, []);

  // Periksa nilai dan predikat
  const scores = problems.map((p) => solvedScores[p.id] ?? 0);
  const averageScore = Math.round(
    scores.reduce((a, b) => a + b, 0) / (problems.length || 1)
  );

  const getPredicate = (avg: number) => {
    if (avg >= 90) return 'Dengan Pujian (Cum Laude)';
    if (avg >= 80) return 'Sangat Memuaskan';
    return 'Memuaskan';
  };

  const predicate = getPredicate(averageScore);

  const studentNim = user && 'nim' in user ? user.nim : 'UTU2026';
  const studentNama = user?.nama ?? 'Mahasiswa';

  const issueDateFormatted = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const certificateNumber = generateCertificateCode(studentNim, averageScore);
  const verificationUrl = `https://pygrade-utu.vercel.app/?verify=${certificateNumber}`;

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  // Render Sertifikat pada Canvas (1920 x 1358 px) untuk download PNG berkualitas tinggi
  useEffect(() => {
    if (!isOpen || !user || !logoImage) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1920;
    const H = 1358;
    canvas.width = W;
    canvas.height = H;

    // 1. Background Gading Bersih
    ctx.fillStyle = '#faf9f5';
    ctx.fillRect(0, 0, W, H);

    // 2. Subtle Watermark Logo / Lingkaran Geometris di Tengah
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 47, 99, 0.03)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 280, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 240, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. Bingkai Luar (Biru Navy Formal #0f294a)
    ctx.strokeStyle = '#0f294a';
    ctx.lineWidth = 16;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // 4. Bingkai Dalam (Aksen Emas #d4af37)
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.strokeRect(58, 58, W - 116, H - 116);

    // Garis ornamen tipis ketiga
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(68, 68, W - 136, H - 136);

    // Logo institusi pada kop sertifikat
    const logoScale = Math.min(240 / logoImage.width, 68 / logoImage.height);
    const logoWidth = logoImage.width * logoScale;
    const logoHeight = logoImage.height * logoScale;
    const logoX = (W - logoWidth) / 2;
    const logoY = 48 + (68 - logoHeight) / 2;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(logoX - 10, logoY - 5, logoWidth + 20, logoHeight + 10, 10);
    ctx.fill();
    ctx.drawImage(logoImage, logoX, logoY, logoWidth, logoHeight);

    // 5. Ornamen Sudut (Corner Brackets Emas)
    const corners = [
      { x: 58, y: 58 },
      { x: W - 58, y: 58 },
      { x: 58, y: H - 58 },
      { x: W - 58, y: H - 58 },
    ];
    ctx.fillStyle = '#d4af37';
    corners.forEach((c) => {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    // 6. Header Platform Evaluasi
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f294a';
    ctx.font = 'bold 22px "Onest", "Segoe UI", sans-serif';
    ctx.letterSpacing = '3px';
    ctx.fillText('SISTEM EVALUASI MANDIRI PRAKTIKUM · PLATFORM PYGRADE UTU', W / 2, 135);

    ctx.fillStyle = '#2563c9';
    ctx.font = '600 26px "Onest", "Segoe UI", sans-serif';
    ctx.letterSpacing = '3px';
    ctx.fillText('LABORATORIUM PEMROGRAMAN KOMPUTER', W / 2, 175);

    // Garis Pemisah Emas di Header
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 200, 205);
    ctx.lineTo(W / 2 + 200, 205);
    ctx.stroke();

    // 7. Judul Sertifikat Sesuai Audit
    ctx.fillStyle = '#0f294a';
    ctx.font = 'bold 44px "Onest", "Segoe UI", serif';
    ctx.letterSpacing = '1px';
    ctx.fillText('SERTIFIKAT PENYELESAIAN LATIHAN MANDIRI', W / 2, 275);

    ctx.fillStyle = '#b48318';
    ctx.font = 'bold 26px "Onest", "Segoe UI", sans-serif';
    ctx.letterSpacing = '1.5px';
    ctx.fillText('PRAKTIKUM PEMROGRAMAN PYTHON (PLATFORM PYGRADE UTU)', W / 2, 320);

    ctx.fillStyle = '#6b7280';
    ctx.font = '18px "JetBrains Mono", monospace';
    ctx.letterSpacing = '1px';
    ctx.fillText(`Kode Registrasi Unik: ${certificateNumber}`, W / 2, 360);

    // 8. Teks Penghargaan & Penerima
    ctx.fillStyle = '#374151';
    ctx.font = 'italic 22px "Onest", "Segoe UI", serif';
    ctx.letterSpacing = '0px';
    ctx.fillText('Diberikan sebagai bukti penyelesaian latihan mandiri kepada:', W / 2, 435);

    // Nama Mahasiswa
    ctx.fillStyle = '#0f294a';
    ctx.font = 'bold 52px "Onest", "Segoe UI", sans-serif';
    ctx.fillText(studentNama, W / 2, 510);

    // Garis Emas Penegasan Nama
    const textWidth = ctx.measureText(studentNama).width;
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2 - Math.max(textWidth / 2 + 40, 240), 535);
    ctx.lineTo(W / 2 + Math.max(textWidth / 2 + 40, 240), 535);
    ctx.stroke();

    // NIM Mahasiswa
    ctx.fillStyle = '#1d4ed8';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.fillText(`NIM: ${studentNim}`, W / 2, 580);

    // 9. Paragraf Pernyataan Capaian
    ctx.fillStyle = '#1f2937';
    ctx.font = '21px "Onest", "Segoe UI", sans-serif';
    ctx.fillText(
      'Telah berhasil menyelesaikan dan lulus seluruh 4 modul latihan praktikum pemrograman Python',
      W / 2,
      645
    );
    ctx.fillText(
      'berbasis CPython 3.11 WebAssembly Sandbox pada platform evaluasi mandiri PyGrade UTU dengan capaian:',
      W / 2,
      680
    );

    // 10. Kartu Nilai & Predikat di Tengah
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 2;
    const badgeW = 680;
    const badgeH = 95;
    const badgeX = (W - badgeW) / 2;
    const badgeY = 715;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f294a';
    ctx.font = 'bold 30px "Onest", "Segoe UI", sans-serif';
    ctx.fillText(`Nilai Rata-Rata Akhir: ${averageScore} / 100`, W / 2, 755);

    ctx.fillStyle = '#059669';
    ctx.font = '600 19px "Onest", "Segoe UI", sans-serif';
    ctx.fillText(`Predikat Kelulusan: ${predicate}`, W / 2, 790);

    // 11. Footer Kiri: QR Code Verifikasi Digital
    const qrSize = 130;
    const qrX = 280;
    const qrY = 960;
    try {
      const qrMatrix = generateQRMatrix(verificationUrl);
      drawQRToCanvas(ctx, qrMatrix, qrX, qrY, qrSize, '#0f294a', '#ffffff');

      // Bingkai QR code
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 2;
      ctx.strokeRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8);
    } catch (e) {
      console.warn('Gagal render QR ke canvas:', e);
    }

    ctx.fillStyle = '#0f294a';
    ctx.font = 'bold 15px "Onest", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Pindai untuk Verifikasi Otentisitas', qrX + qrSize / 2, qrY + qrSize + 28);
    ctx.fillStyle = '#6b7280';
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillText(`pygrade-utu.vercel.app/?verify=${certificateNumber}`, qrX + qrSize / 2, qrY + qrSize + 48);

    // 12. Footer Kanan: Pernyataan Penerbitan Otomatis Sistem
    const sigX = W - 420;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4b5563';
    ctx.font = '18px "Onest", "Segoe UI", sans-serif';
    ctx.fillText(`Diterbitkan pada: ${issueDateFormatted}`, sigX, 990);

    // Pernyataan pengesahan otomatis (sesuai rekomendasi audit)
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 18px "Onest", sans-serif';
    ctx.fillText('Pengesahan Dokumen Digital:', sigX, 1030);

    ctx.fillStyle = '#4b5563';
    ctx.font = 'italic 16px "Onest", sans-serif';
    ctx.fillText('Diterbitkan secara otomatis oleh Sistem Evaluasi Mandiri', sigX, 1065);
    ctx.fillText('PyGrade UTU sebagai bukti penyelesaian seluruh modul latihan.', sigX, 1092);

    // Garis Penutup
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sigX - 160, 1120);
    ctx.lineTo(sigX + 160, 1120);
    ctx.stroke();

    ctx.fillStyle = '#0f294a';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText('PYGRADE ENGINE · SHA256 VALIDATED', sigX, 1145);
  }, [isOpen, user, problems, solvedScores, averageScore, predicate, issueDateFormatted, certificateNumber, verificationUrl, logoImage]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !user) return;
    setIsExporting(true);

    try {
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.download = `Sertifikat-Latihan-Mandiri-${studentNim}.png`;
      a.href = dataUrl;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      console.error('Gagal mengunduh gambar sertifikat:', e);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(verificationUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    });
  };

  if (!isOpen || !user) return null;

  // Generate SVG QR Matrix for web view
  const qrMatrix = generateQRMatrix(verificationUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081730]/85 p-2 sm:p-4 animate-overlay-fade overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-enter relative flex flex-col w-full max-w-[1080px] max-h-[96vh] rounded-[1.5rem] bg-white shadow-2xl border border-[#e6e8ec] overflow-hidden my-auto">
        {/* Header Modal */}
        <div className="bg-[#0f2f63] text-white px-5 sm:px-8 py-4 flex items-center justify-between gap-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400/20 text-amber-300 border border-amber-400/30">
              <Award className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="certificate-modal-title"
                className="text-base sm:text-lg font-medium text-white"
              >
                SERTIFIKAT PENYELESAIAN LATIHAN MANDIRI
              </h2>
              <p className="text-xs text-white/70">
                Diterbitkan secara otomatis oleh Sistem Evaluasi Mandiri PyGrade UTU
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer"
              title="Cetak atau Simpan PDF"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cetak PDF</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563c9] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1d52ad] transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              title="Unduh Sertifikat Format PNG Berkualitas Tinggi"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isExporting ? 'Mengekspor...' : 'Unduh PNG HD'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup jendela sertifikat"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20 transition-colors shrink-0 ml-1 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Info Banner Verifikasi */}
        <div className="bg-[#eaf1fd] border-b border-[#5790e6]/30 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#0f2f63] shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#2563c9] shrink-0" />
            <span>
              Kode Registrasi: <strong className="font-mono text-[#0f2f63]">{certificateNumber}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563c9] hover:underline cursor-pointer"
          >
            {copiedLink ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700 font-semibold">Tautan Verifikasi Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Salin Tautan Verifikasi</span>
              </>
            )}
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#f4f4f4]/60">
          {/* Hidden Canvas untuk Export PNG Berkualitas Tinggi (1920x1358) */}
          <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

          {/* HTML Responsive Interactive Certificate Frame */}
          <div className="mx-auto max-w-[880px] rounded-2xl bg-[#faf9f5] border-8 border-[#0f294a] p-6 sm:p-10 shadow-lg relative text-center space-y-6">
            {/* Inner Gold Border */}
            <div className="absolute inset-2 sm:inset-3 border-2 border-[#d4af37] rounded-xl pointer-events-none" />

            {/* Header Platform */}
            <div className="space-y-1 relative z-10">
              <span className="mx-auto mb-2 inline-flex items-center rounded-lg bg-white px-2.5 py-1 shadow-sm">
                <img
                  src="/logo-utu.jpg"
                  alt="Logo Universitas Teuku Umar"
                  className="h-8 w-auto max-w-[140px] object-contain sm:h-10"
                />
              </span>
              <p className="text-[10px] sm:text-xs font-medium text-[#52637a]">
                Program Studi Teknologi Informasi · Fakultas Teknik · Universitas Teuku Umar
              </p>
              <p className="text-[10px] sm:text-xs font-bold tracking-widest uppercase text-[#0f294a]">
                Sistem Evaluasi Mandiri Praktikum · Platform PyGrade UTU
              </p>
              <p className="text-xs sm:text-sm font-semibold tracking-wider text-[#2563c9]">
                Laboratorium Pemrograman Komputer
              </p>
              <div className="w-32 h-0.5 bg-[#d4af37] mx-auto mt-2" />
            </div>

            {/* Judul Utama Dokumen */}
            <div className="space-y-1 relative z-10 pt-2">
              <h3 className="text-xl sm:text-3xl font-serif font-bold text-[#0f294a] tracking-tight">
                SERTIFIKAT PENYELESAIAN LATIHAN MANDIRI
              </h3>
              <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#b48318]">
                PRAKTIKUM PEMROGRAMAN PYTHON (PLATFORM PYGRADE UTU)
              </p>
              <p className="text-[11px] font-mono text-gray-500 pt-0.5">
                Kode Registrasi: {certificateNumber}
              </p>
            </div>

            {/* Nama Penerima */}
            <div className="space-y-1.5 relative z-10 pt-2">
              <p className="text-xs text-gray-600 italic">
                Diberikan sebagai bukti penyelesaian latihan mandiri kepada:
              </p>
              <h4 className="text-2xl sm:text-4xl font-bold text-[#0f294a] tracking-tight">
                {studentNama}
              </h4>
              <div className="w-48 sm:w-64 h-0.5 bg-[#d4af37] mx-auto" />
              <p className="text-xs sm:text-sm font-mono font-bold text-[#2563c9]">
                NIM: {studentNim}
              </p>
            </div>

            {/* Pernyataan Capaian */}
            <div className="max-w-xl mx-auto text-xs sm:text-sm text-gray-700 leading-relaxed relative z-10">
              Telah berhasil menyelesaikan seluruh 4 modul evaluasi pemrograman Python berbasis CPython 3.11 WebAssembly Sandbox pada platform evaluasi mandiri PyGrade UTU dengan capaian:
            </div>

            {/* Badge Nilai & Predikat */}
            <div className="inline-flex flex-col items-center justify-center bg-white border border-gray-200 rounded-xl px-6 py-3 shadow-xs relative z-10">
              <span className="text-base sm:text-xl font-bold text-[#0f294a]">
                Nilai Rata-Rata Akhir: {averageScore} / 100
              </span>
              <span className="text-xs sm:text-sm font-semibold text-emerald-700">
                Predikat: {predicate}
              </span>
            </div>

            {/* Footer: QR Code & Pernyataan Penerbitan Otomatis */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-[#d4af37]/40 relative z-10 text-left items-center">
              {/* QR Code Verifikasi */}
              <div className="flex items-center gap-3.5">
                <div className="h-20 w-20 shrink-0 bg-white p-1 rounded-lg border border-[#d4af37] shadow-xs">
                  <svg
                    viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}
                    className="w-full h-full"
                    aria-label="QR Code Verifikasi Sertifikat"
                  >
                    {qrMatrix.map((row, rIdx) =>
                      row.map((cell, cIdx) =>
                        cell ? (
                          <rect
                            key={`${rIdx}-${cIdx}`}
                            x={cIdx}
                            y={rIdx}
                            width="1"
                            height="1"
                            fill="#0f294a"
                          />
                        ) : null
                      )
                    )}
                  </svg>
                </div>
                <div className="space-y-1 text-[11px]">
                  <span className="font-bold text-[#0f294a] block">
                    Verifikasi Keaslian Dokumen
                  </span>
                  <p className="text-gray-500 leading-snug">
                    Pindai QR code atau buka rute verifikasi sistem untuk memvalidasi nomor registrasi.
                  </p>
                  <a
                    href={verificationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[10px] text-[#2563c9] hover:underline"
                  >
                    <span>Buka Tautan Verifikasi</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </div>
              </div>

              {/* Pengesahan Otomatis */}
              <div className="text-right space-y-1 text-xs">
                <p className="text-gray-500">Diterbitkan pada: {issueDateFormatted}</p>
                <p className="font-semibold text-[#0f294a]">
                  Diterbitkan secara otomatis oleh Sistem Evaluasi Mandiri PyGrade UTU sebagai bukti penyelesaian seluruh modul latihan
                </p>
                <p className="font-mono text-[10px] text-gray-400">
                  ID: {certificateNumber}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
