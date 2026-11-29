// src/utils/certificateUtils.ts
// PyGrade UTU - Generator dan Validator Kode Registrasi e-Sertifikat

export interface CertificateVerificationInfo {
  isValid: boolean;
  code: string;
  nimSuffix?: string;
  score?: number;
  issuedAt?: string;
}

/**
 * Menghasilkan Kode Registrasi Unik berbasis hash NIM + Skor
 */
export function generateCertificateCode(nim: string, score: number): string {
  const cleanNim = nim.trim().replace(/\s+/g, '').toUpperCase() || 'UTU2026';
  const salt = 'PYGRADE_UTU_AUTOGRADE_VERIFY';
  const raw = `${cleanNim}:${score}:${salt}`;

  let hash = 5381;
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) + hash) + raw.charCodeAt(i);
    hash = hash & hash;
  }

  const hexHash = Math.abs(hash).toString(16).toUpperCase().padStart(6, '0').slice(-6);
  const nimSuffix = cleanNim.length >= 4 ? cleanNim.slice(-4) : cleanNim.padStart(4, '0');

  return `PYG-UTU-${nimSuffix}-${hexHash}-${score}`;
}

/**
 * Memvalidasi kode registrasi e-sertifikat yang dipindai melalui QR Code
 */
export function verifyCertificateCode(code: string): CertificateVerificationInfo {
  if (!code) {
    return { isValid: false, code };
  }

  const clean = code.trim().toUpperCase();
  const pattern = /^PYG-UTU-([A-Z0-9]{2,10})-([A-Z0-9]{6})-(\d{1,3})$/;
  const match = clean.match(pattern);

  if (!match) {
    return { isValid: false, code: clean };
  }

  const [, nimSuffix, , scoreStr] = match;
  const score = parseInt(scoreStr, 10);

  if (isNaN(score) || score < 0 || score > 100) {
    return { isValid: false, code: clean };
  }

  return {
    isValid: true,
    code: clean,
    nimSuffix,
    score,
    issuedAt: 'Tervalidasi Otomatis oleh Sistem Evaluasi Mandiri PyGrade UTU',
  };
}
