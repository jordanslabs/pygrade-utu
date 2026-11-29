import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { Navbar } from './Navbar';
import type { AuthUser, UserRole } from '../services/authService';

interface HeroSectionProps {
  user: AuthUser | null;
  onOpenAuth: (role?: UserRole) => void;
  onLogout: () => void;
  onOpenLecturerDashboard: () => void;
  onOpenGrader: (problemId?: string) => void;
  onOpenSus: () => void;
  isMenuOpen: boolean;
  onToggleMenu: (open: boolean) => void;
  solvedCount: number;
  totalProblems: number;
  isEligibleForCertificate?: boolean;
  onOpenCertificate?: () => void;
}

interface TitleStepWord {
  key: string;
  word: string;
  color: string;
  activeTextClass: string;
  textShadow: string;
  cursorColor: string;
  cursorShadow: string;
  borderColor: string;
  bgBadge: string;
  badgeTextColor: string;
  dotColor: string;
  phaseLabel: string;
}

const TITLE_WORDS: TitleStepWord[] = [
  {
    key: 'code',
    word: 'CODE.',
    color: '#60A5FA', // Biru elektrik
    activeTextClass: 'text-white',
    textShadow:
      '0 0 20px rgba(96, 165, 250, 0.9), 0 0 45px rgba(96, 165, 250, 0.5), 0 0 70px rgba(96, 165, 250, 0.25)',
    cursorColor: '#60A5FA',
    cursorShadow: '0 0 16px rgba(96, 165, 250, 0.9)',
    borderColor: 'rgba(96, 165, 250, 0.35)',
    bgBadge: 'rgba(96, 165, 250, 0.12)',
    badgeTextColor: '#93c5fd',
    dotColor: '#60A5FA',
    phaseLabel: 'Fase 01 · Penulisan Kode Solusi Python',
  },
  {
    key: 'test',
    word: 'TEST.',
    color: '#FBBF24', // Amber hangat
    activeTextClass: 'text-[#FBBF24]',
    textShadow:
      '0 0 20px rgba(251, 191, 36, 0.85), 0 0 45px rgba(251, 191, 36, 0.5), 0 0 70px rgba(251, 191, 36, 0.25)',
    cursorColor: '#FBBF24',
    cursorShadow: '0 0 16px rgba(251, 191, 36, 0.9)',
    borderColor: 'rgba(251, 191, 36, 0.35)',
    bgBadge: 'rgba(251, 191, 36, 0.12)',
    badgeTextColor: '#fde68a',
    dotColor: '#FBBF24',
    phaseLabel: 'Fase 02 · Evaluasi Otomatis Test Case',
  },
  {
    key: 'pass',
    word: 'PASS.',
    color: '#34D399', // Hijau emerald
    activeTextClass: 'text-[#34D399]',
    textShadow:
      '0 0 20px rgba(52, 211, 153, 0.9), 0 0 45px rgba(52, 211, 153, 0.5), 0 0 70px rgba(52, 211, 153, 0.25)',
    cursorColor: '#34D399',
    cursorShadow: '0 0 16px rgba(52, 211, 153, 0.9)',
    borderColor: 'rgba(52, 211, 153, 0.35)',
    bgBadge: 'rgba(52, 211, 153, 0.12)',
    badgeTextColor: '#a7f3d0',
    dotColor: '#34D399',
    phaseLabel: 'Fase 03 · 100% Seluruh Kasus Uji Lolos',
  },
];

export function HeroSection({
  user,
  onOpenAuth,
  onLogout,
  onOpenLecturerDashboard,
  onOpenGrader,
  onOpenSus,
  isMenuOpen,
  onToggleMenu,
  solvedCount,
  totalProblems,
  isEligibleForCertificate,
  onOpenCertificate,
}: HeroSectionProps) {
  // Animasi siklus aktif berulang setiap 1,8 detik (1800ms)
  const [activeStep, setActiveStep] = useState<number>(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 3);
    }, 1800);

    return () => clearInterval(interval);
  }, []);

  return (
    <section
      aria-label="Hero PyGrade UTU"
      className="relative overflow-hidden rounded-[2rem] bg-[#0f2f63] text-white min-h-[600px] lg:min-h-[680px] flex flex-col justify-between"
    >
      {/* Subtle architectural grid lines & depth lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 88% 8%, rgba(37, 99, 201, 0.34), transparent 46%), radial-gradient(circle at 28% 96%, rgba(11, 110, 151, 0.28), transparent 44%)',
        }}
      />

      {/* Transparent Header inside Hero card */}
      <Navbar
        user={user}
        onOpenAuth={onOpenAuth}
        onLogout={onLogout}
        onOpenLecturerDashboard={onOpenLecturerDashboard}
        onOpenGrader={onOpenGrader}
        onOpenSus={onOpenSus}
        isMenuOpen={isMenuOpen}
        onToggleMenu={onToggleMenu}
        isEligibleForCertificate={isEligibleForCertificate}
        onOpenCertificate={onOpenCertificate}
      />

      {/* Main Editorial Hero Content */}
      <div className="relative z-10 flex-1 flex flex-col justify-between px-6 pt-10 pb-8 sm:px-10 sm:pt-14 sm:pb-12 lg:px-14 lg:pt-16 lg:pb-14 gap-12">
        <div className="max-w-4xl space-y-6">
          <p className="text-xs sm:text-sm text-[#8fb8f3] font-normal tracking-wide">
            Program Studi Teknologi Informasi · Fakultas Teknik · Universitas Teuku Umar
          </p>

          {/* Animated Header with Staggered Entrance & Sequential Step Loop */}
          <div className="space-y-3">
            <h1
              aria-label="CODE. TEST. PASS."
              className="text-5xl sm:text-7xl lg:text-[5.5rem] font-medium leading-[0.98] tracking-[-0.03em] flex flex-wrap items-baseline gap-x-3 sm:gap-x-4 lg:gap-x-5 select-none"
              style={{ textWrap: 'balance' }}
            >
              {TITLE_WORDS.map((item, idx) => {
                const isActive = activeStep === idx;
                return (
                  <span
                    key={item.key}
                    onClick={() => setActiveStep(idx)}
                    className={`inline-block cursor-pointer transition-all duration-500 ease-in-out animate-hero-slide-up ${
                      isActive
                        ? `${item.activeTextClass} opacity-100 scale-100`
                        : 'text-white/60 opacity-50 hover:opacity-75 scale-[0.99]'
                    }`}
                    style={{
                      animationDelay: `${idx * 150}ms`,
                      textShadow: isActive ? item.textShadow : 'none',
                    }}
                    title={`Klik untuk menyorot ${item.word}`}
                  >
                    {item.word}
                  </span>
                );
              })}

              {/* Terminal Blinking Cursor */}
              <span
                aria-hidden="true"
                className="inline-block font-mono font-light ml-0.5 sm:ml-1 animate-terminal-blink transition-all duration-500 select-none text-4xl sm:text-6xl lg:text-7xl"
                style={{
                  color: TITLE_WORDS[activeStep].cursorColor,
                  textShadow: TITLE_WORDS[activeStep].cursorShadow,
                }}
              >
                _
              </span>
            </h1>

            {/* Real-time Interactive Stage Flow Badge */}
            <div className="flex items-center gap-2 pt-1 min-h-[30px]">
              <div
                className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-mono border backdrop-blur-md transition-all duration-500 shadow-xs"
                style={{
                  borderColor: TITLE_WORDS[activeStep].borderColor,
                  backgroundColor: TITLE_WORDS[activeStep].bgBadge,
                  color: TITLE_WORDS[activeStep].badgeTextColor,
                }}
              >
                <span
                  className="h-2 w-2 rounded-full transition-colors duration-500"
                  style={{
                    backgroundColor: TITLE_WORDS[activeStep].dotColor,
                    boxShadow: `0 0 8px ${TITLE_WORDS[activeStep].dotColor}`,
                  }}
                />
                <span className="font-semibold tracking-wide">
                  {TITLE_WORDS[activeStep].phaseLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="max-w-2xl space-y-3 pt-2">
            <p className="text-xl sm:text-2xl font-medium text-white/95 leading-snug">
              Umpan Balik Instan, Belajar Lebih Mandiri
            </p>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed max-w-xl">
              Platform praktikum pemrograman Python terisolasi berbasis evaluasi test case
              otomatis. Dirancang khusus untuk membantu mahasiswa Teknologi Informasi UTU
              memvalidasi logika program secara objektif, cepat, dan terukur.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onOpenGrader('modul-01')}
              className="group inline-flex items-center gap-3 rounded-full bg-[#2563c9] px-7 py-3.5 text-sm sm:text-base font-medium text-white hover:bg-[#3171d8] transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5790e6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f2f63] cursor-pointer"
            >
              <span>Mulai Praktikum Sekarang</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </button>

            <a
              href="#modul"
              className="inline-flex items-center gap-2 px-3 py-2 text-sm text-white/80 hover:text-white transition-colors whitespace-nowrap"
            >
              <span>Lihat 4 Modul Soal</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Bottom row: Left progress text + Right Glassmorphism Status Card */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pt-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm text-white/65">
            <span>CPython 3.11 WASM Sandbox</span>
            <span aria-hidden="true">·</span>
            <span>Evaluasi Public &amp; Hidden Test Cases</span>
            {solvedCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#8fb8f3] font-medium tabular-nums">
                  Progres Sesi: {solvedCount}/{totalProblems} Modul Lulus
                </span>
              </>
            )}
          </div>

          {/* Glassmorphism Status Card in bottom corner */}
          <div className="w-full lg:w-[440px] rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur-md p-5 sm:p-6">
            <div className="grid grid-cols-2 gap-4 pb-5 border-b border-white/15">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#8fb8f3]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-normal">Akurasi Penilaian</span>
                </div>
                <p className="text-lg sm:text-xl font-medium text-white tabular-nums">
                  100% CPython Standar
                </p>
                <p className="text-xs text-white/65">Berbasis WebAssembly</p>
              </div>

              <div className="space-y-1.5 border-l border-white/15 pl-4">
                <div className="flex items-center gap-2 text-[#8fb8f3]">
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-normal">Kecepatan Evaluasi</span>
                </div>
                <p className="text-lg sm:text-xl font-medium text-white tabular-nums">
                  &lt; 50ms Rata-rata
                </p>
                <p className="text-xs text-white/65">Web Worker Isolation</p>
              </div>
            </div>

            <div className="pt-4 flex items-center justify-between text-xs text-white/65">
              <span>Sistem Evaluasi Mandiri Mahasiswa</span>
              <span className="text-emerald-400 font-medium">● Sandbox Aktif</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
