import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  HelpCircle,
  Lightbulb,
  Lock,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Terminal,
  X,
  XCircle,
} from 'lucide-react';
import type { Difficulty, Problem } from '../data/problems';
import type { UserRole } from '../services/authService';
import {
  evaluatePythonCode,
  getPyodideStatus,
  initPyodideEngine,
  onPyodideStatusChange,
  type EvaluationResult,
  type PyodideStatus,
  type VerdictStatus,
} from '../utils/pythonEvaluator';

type ProblemTab = 'materi' | 'praktik';
type MobileSection = 'materi' | 'editor';

interface AutoGraderModalProps {
  isOpen: boolean;
  problems: Problem[];
  activeProblemId: string;
  onSelectProblem: (problemId: string) => void;
  onClose: () => void;
  onScoreUpdate: (
    problemId: string,
    score: number,
    attemptCount?: number,
    hintsUsed?: number,
    code?: string
  ) => void;
  userRole?: UserRole;
  executionMode?: 'local' | 'backend';
  onExecutionModeChange?: (mode: 'local' | 'backend') => void;
  backendUrl?: string;
  onBackendUrlChange?: (url: string) => void;
}

function getDifficultyClasses(difficulty: Difficulty): string {
  switch (difficulty) {
    case 'Mudah':
      return 'bg-[#0b6e97]/20 text-[#8fe1ff] border-[#0b6e97]/40';
    case 'Sedang':
      return 'bg-[#2563c9]/25 text-[#a7c8ff] border-[#5790e6]/40';
    case 'Sulit':
      return 'bg-amber-500/20 text-amber-200 border-amber-400/35';
  }
}

function getVerdictTheme(verdict: VerdictStatus) {
  switch (verdict) {
    case 'ACCEPTED':
      return {
        container: 'bg-emerald-50 border-emerald-200 text-emerald-950',
        label: 'bg-emerald-600 text-white',
        icon: <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />,
      };
    case 'WRONG ANSWER':
      return {
        container: 'bg-amber-50 border-amber-200 text-amber-950',
        label: 'bg-amber-600 text-white',
        icon: <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />,
      };
    case 'TIME LIMIT EXCEEDED':
      return {
        container: 'bg-orange-50 border-orange-300 text-orange-950',
        label: 'bg-orange-600 text-white',
        icon: <Clock className="h-4 w-4 text-orange-600 shrink-0" aria-hidden="true" />,
      };
    case 'SYNTAX ERROR':
    case 'RUNTIME ERROR':
      return {
        container: 'bg-rose-50 border-rose-200 text-rose-950',
        label: 'bg-rose-600 text-white',
        icon: <XCircle className="h-4 w-4 text-rose-600 shrink-0" aria-hidden="true" />,
      };
  }
}

export function AutoGraderModal({
  isOpen,
  problems,
  activeProblemId,
  onSelectProblem,
  onClose,
  onScoreUpdate,
}: AutoGraderModalProps) {
  const activeProblem =
    problems.find((p) => p.id === activeProblemId) ?? problems[0];

  const [activeTab, setActiveTab] = useState<ProblemTab>('materi');
  const [mobileSection, setMobileSection] = useState<MobileSection>('materi');

  const [codeByProblem, setCodeByProblem] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const p of problems) {
      initial[p.id] = p.starterCode;
    }
    return initial;
  });

  const [isRunning, setIsRunning] = useState(false);
  const [resultsByProblem, setResultsByProblem] = useState<
    Record<string, EvaluationResult | null>
  >({});

  // Pemisahan Counter Percobaan: Uji Sampel vs Submit Penilaian
  const [sampleAttemptsByProblem, setSampleAttemptsByProblem] = useState<Record<string, number>>({});
  const [submitAttemptsByProblem, setSubmitAttemptsByProblem] = useState<Record<string, number>>({});

  // Pelacak Petunjuk Bertingkat
  const [unlockedHintStage, setUnlockedHintStage] = useState<Record<string, number>>({});
  const [isHintPanelOpen, setIsHintPanelOpen] = useState(false);
  const [activeHintTab, setActiveHintTab] = useState<1 | 2 | 3>(1);

  // Status Pyodide Runtime
  const [pyodideState, setPyodideState] = useState<{ status: PyodideStatus; message: string }>(
    () => getPyodideStatus()
  );

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const currentCode = codeByProblem[activeProblem.id] ?? activeProblem.starterCode;
  const currentResult = resultsByProblem[activeProblem.id] ?? null;
  const currentSampleAttempt = sampleAttemptsByProblem[activeProblem.id] ?? 0;
  const currentSubmitAttempt = submitAttemptsByProblem[activeProblem.id] ?? 0;
  const currentHintStage = unlockedHintStage[activeProblem.id] ?? 0;

  // Dengarkan status runtime Pyodide
  useEffect(() => {
    if (isOpen) {
      initPyodideEngine();
    }
    const unsubscribe = onPyodideStatusChange((state) => {
      setPyodideState(state);
    });
    return unsubscribe;
  }, [isOpen]);

  // Sinkronisasi line count
  const lineCount = Math.max(currentCode.split('\n').length, 1);

  const handleOpenHint = () => {
    if (currentHintStage === 0) {
      setUnlockedHintStage((prev) => ({
        ...prev,
        [activeProblem.id]: 1,
      }));
      setActiveHintTab(1);
    } else {
      setActiveHintTab(currentHintStage as 1 | 2 | 3);
    }
    setIsHintPanelOpen(true);
  };

  const handleUnlockNextHint = () => {
    if (currentHintStage < 3) {
      const nextStage = (currentHintStage + 1) as 1 | 2 | 3;
      setUnlockedHintStage((prev) => ({
        ...prev,
        [activeProblem.id]: nextStage,
      }));
      setActiveHintTab(nextStage);
    }
  };

  const handleCodeChange = (newCode: string) => {
    setCodeByProblem((prev) => ({
      ...prev,
      [activeProblem.id]: newCode,
    }));
  };

  const handleResetCode = () => {
    if (window.confirm('Kembalikan kode editor ke kode templat awal modul ini?')) {
      handleCodeChange(activeProblem.starterCode);
    }
  };

  // Keyboard shortcut Tab = 4 spasi
  const handleEditorKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = textareaRef.current;
      if (!ta) return;

      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const value = ta.value;

      const updated = value.substring(0, start) + '    ' + value.substring(end);
      handleCodeChange(updated);

      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 4;
      });
    }
  };

  const handleEditorScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  // Eksekusi Evaluasi Python (Sample vs Submit)
  const runEvaluation = async (mode: 'sample' | 'submit') => {
    setIsRunning(true);

    if (mode === 'sample') {
      // Tombol Jalankan Sampel: hanya menambah counter Uji Sampel #N dan menguji public cases
      setSampleAttemptsByProblem((prev) => ({
        ...prev,
        [activeProblem.id]: (prev[activeProblem.id] ?? 0) + 1,
      }));
    } else {
      // Tombol Submit & Nilai Otomatis: menambah counter Submit Attempt #N dan menguji seluruh test cases
      const newSubmitCount = (submitAttemptsByProblem[activeProblem.id] ?? 0) + 1;
      setSubmitAttemptsByProblem((prev) => ({
        ...prev,
        [activeProblem.id]: newSubmitCount,
      }));
    }

    try {
      const result = await evaluatePythonCode(activeProblem, currentCode, mode);
      setResultsByProblem((prev) => ({ ...prev, [activeProblem.id]: result }));

      // Simpan nilai resmi ke database hanya jika mode 'submit'
      if (mode === 'submit') {
        const attempts = (submitAttemptsByProblem[activeProblem.id] ?? 0) + 1;
        const hints = unlockedHintStage[activeProblem.id] ?? 0;
        onScoreUpdate(activeProblem.id, result.score, attempts, hints, currentCode);
      }
    } catch (err: any) {
      console.error('Evaluasi Pyodide gagal:', err);
    } finally {
      setIsRunning(false);
    }
  };

  const publicTestCases = activeProblem.testCases.filter((tc) => tc.isPublic);
  const hiddenTestCasesCount = activeProblem.testCases.length - publicTestCases.length;

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="autograder-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081730]/75 p-2 sm:p-4 animate-overlay-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-enter flex flex-col w-full max-w-[1360px] h-[95vh] rounded-[1.5rem] bg-white shadow-2xl border border-[#e6e8ec] overflow-hidden">
        {/* Modal Header */}
        <div className="bg-[#0f2f63] text-white px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            {/* Quick Switcher 01 - 04 */}
            <div
              role="group"
              aria-label="Pemilih cepat soal praktikum"
              className="flex items-center gap-1 rounded-lg bg-white/10 p-1 shrink-0"
            >
              {problems.map((p) => {
                const isActive = p.id === activeProblem.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectProblem(p.id)}
                    aria-pressed={isActive}
                    aria-label={`Pilih Modul ${p.number}: ${p.title}`}
                    className={`px-2 py-1 rounded-md font-mono text-xs font-medium transition-colors tabular-nums cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0f2f63]'
                        : 'text-white/75 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {p.number}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-xs text-[#8fb8f3] font-semibold hidden sm:inline">
                MODUL {activeProblem.number}
              </span>
              <h2
                id="autograder-modal-title"
                className="text-xs sm:text-sm font-medium text-white truncate max-w-[140px] sm:max-w-xs md:max-w-md"
              >
                {activeProblem.title}
              </h2>
              <span
                className={`border rounded-full px-2 py-0.5 text-[10px] font-medium shrink-0 ${getDifficultyClasses(
                  activeProblem.difficulty
                )}`}
              >
                {activeProblem.difficulty}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Indikator Status Runtime CPython 3.11 WebAssembly */}
            <div
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-mono text-[#eaf1fd]"
              title={pyodideState.message}
            >
              <Cpu className="h-3.5 w-3.5 text-[#5790e6] shrink-0" />
              <span className="hidden md:inline">
                {pyodideState.status === 'ready'
                  ? 'CPython 3.11 WASM'
                  : pyodideState.status === 'loading'
                  ? 'Memuat CPython...'
                  : pyodideState.status === 'evaluating'
                  ? 'Mengeksekusi...'
                  : 'CPython Sandbox'}
              </span>
              <span
                className={`h-2 w-2 rounded-full ${
                  pyodideState.status === 'ready'
                    ? 'bg-emerald-400'
                    : pyodideState.status === 'loading'
                    ? 'bg-amber-400 animate-pulse'
                    : pyodideState.status === 'evaluating'
                    ? 'bg-blue-400 animate-ping'
                    : 'bg-rose-400'
                }`}
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup editor modul"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20 transition-colors shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Explicit Mobile Tab Switcher (Visible only on < lg) */}
        <div className="flex border-b border-[#e6e8ec] bg-[#f4f4f4] lg:hidden shrink-0">
          <button
            type="button"
            onClick={() => setMobileSection('materi')}
            className={`flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              mobileSection === 'materi'
                ? 'border-[#2563c9] text-[#2563c9] bg-white font-bold'
                : 'border-transparent text-[#0f2f63]/60 hover:text-[#0f2f63]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span>1. Materi &amp; Soal</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileSection('editor')}
            className={`flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              mobileSection === 'editor'
                ? 'border-[#2563c9] text-[#2563c9] bg-white font-bold'
                : 'border-transparent text-[#0f2f63]/60 hover:text-[#0f2f63]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5 shrink-0" />
            <span>2. Editor &amp; Hasil</span>
          </button>
        </div>

        {/* Modal 2-Column Workspace Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 divide-y lg:divide-y-0 lg:divide-x divide-[#e6e8ec] overflow-hidden">
          {/* Panel Kiri: Panduan Materi & Soal Tantangan */}
          <aside
            className={`lg:col-span-5 flex flex-col bg-[#f4f4f4]/40 overflow-hidden ${
              mobileSection === 'materi' ? 'block' : 'hidden lg:flex'
            }`}
          >
            {/* Tab Internal: Konsep Materi vs Tantangan */}
            <div className="flex border-b border-[#e6e8ec] bg-[#f4f4f4] shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('materi')}
                className={`flex-1 py-2.5 px-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'materi'
                    ? 'border-[#2563c9] text-[#2563c9] bg-white font-semibold'
                    : 'border-transparent text-[#0f2f63]/60 hover:text-[#0f2f63]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span>Materi &amp; Analogi</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('praktik')}
                className={`flex-1 py-2.5 px-3 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'praktik'
                    ? 'border-[#2563c9] text-[#2563c9] bg-white font-semibold'
                    : 'border-transparent text-[#0f2f63]/60 hover:text-[#0f2f63]'
                }`}
              >
                <Code2 className="h-3.5 w-3.5 shrink-0" />
                <span>Tantangan Praktikum</span>
              </button>
            </div>

            {/* Scrollable Container Panel Kiri */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
              {activeTab === 'materi' ? (
                /* Tab 1: Materi & Analogi */
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="text-[11px] font-mono text-[#2563c9] uppercase tracking-wider font-semibold">
                      Panduan Belajar Modul {activeProblem.number}
                    </span>
                    <h3 className="text-lg font-medium text-[#0f2f63] leading-snug">
                      {activeProblem.topic}
                    </h3>
                    <p className="text-xs text-[#0f2f63]/75 leading-relaxed">
                      {activeProblem.summary}
                    </p>
                  </div>

                  {/* Poin Konsep Inti */}
                  <div className="space-y-2.5 pt-2 border-t border-[#e6e8ec]">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0f2f63]/75 flex items-center gap-1.5">
                      <Lightbulb className="h-3.5 w-3.5 text-[#2563c9]" />
                      <span>Ringkasan Konsep Inti</span>
                    </h4>
                    <div className="space-y-2">
                      {activeProblem.materi.ringkasan.map((poin, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 rounded-xl bg-white border border-[#e6e8ec] p-3 text-xs text-[#0f2f63]"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2563c9]/10 text-[10px] font-semibold text-[#2563c9]">
                            {idx + 1}
                          </span>
                          <p className="leading-relaxed">{poin}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Contoh Kode Analogi */}
                  <div className="space-y-1.5 pt-1">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0f2f63]/75">
                      Contoh Kode Analogi
                    </h4>
                    <div className="rounded-xl bg-[#081730] border border-white/10 p-3.5 text-xs font-mono text-[#eef4ff] overflow-x-auto shadow-inner">
                      <pre className="whitespace-pre">{activeProblem.materi.contohKode}</pre>
                    </div>
                    <p className="text-[11px] text-[#0f2f63]/55 italic">
                      *Contoh di atas merupakan analogi logika serupa dan bukan kunci jawaban langsung soal ini.
                    </p>
                  </div>

                  {/* Tips & Kesalahan Umum Pemula */}
                  <div className="space-y-2 rounded-xl bg-amber-50/70 border border-amber-200/80 p-3.5">
                    <h4 className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      <span>Tips Penting untuk Pemula</span>
                    </h4>
                    <ul className="space-y-1.5 text-xs text-amber-950/90 list-disc pl-4 leading-relaxed">
                      {activeProblem.materi.tipsPemula.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Action CTA */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('praktik');
                        setMobileSection('editor');
                      }}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#2563c9] px-4 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-[#1d52ad] transition-all shadow-sm cursor-pointer"
                    >
                      <span>Saya Paham, Lanjut ke Editor Praktik</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Tab 2: Tantangan Praktikum */
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[#2563c9]">
                      Modul {activeProblem.number} · {activeProblem.topic}
                    </p>
                    <h3 className="text-lg font-medium text-[#0f2f63] leading-snug">
                      {activeProblem.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#0f2f63]/80 leading-relaxed">
                      {activeProblem.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#e6e8ec]">
                    <div className="space-y-1">
                      <h4 className="text-xs font-medium text-[#0f2f63]/65">
                        Format Masukan (stdin)
                      </h4>
                      <p className="text-xs text-[#0f2f63] bg-white border border-[#e6e8ec] rounded-xl p-3 leading-relaxed">
                        {activeProblem.inputFormat}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-xs font-medium text-[#0f2f63]/65">
                        Format Keluaran (stdout)
                      </h4>
                      <p className="text-xs text-[#0f2f63] bg-white border border-[#e6e8ec] rounded-xl p-3 leading-relaxed">
                        {activeProblem.outputFormat}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-xs font-medium text-[#0f2f63]/65">
                        Batasan Nilai
                      </h4>
                      <ul className="space-y-1 text-xs text-[#0f2f63]/80 list-disc pl-4">
                        {activeProblem.constraints.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Bantuan Pedagogis Bertingkat */}
                  <div className="rounded-xl border border-amber-200/90 bg-amber-50/70 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Lightbulb className="h-4 w-4 text-amber-600 shrink-0" />
                        <h4 className="font-semibold text-xs text-amber-950">
                          Bantuan Bertingkat (3 Tahap)
                        </h4>
                      </div>
                      <span className="text-[10px] font-mono font-medium text-amber-800 bg-amber-200/60 px-2 py-0.5 rounded-full">
                        {currentHintStage === 0 ? 'Terkunci' : `Tahap ${currentHintStage}/3 Terbuka`}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-900/80 leading-relaxed">
                      Dapatkan bimbingan logika secara bertahap tanpa membocorkan kunci jawaban langsung.
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenHint}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 transition-colors shadow-xs cursor-pointer"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>
                        {currentHintStage === 0
                          ? 'Butuh Petunjuk? (Buka Tahap 1/3)'
                          : `Lihat Petunjuk (Tahap ${currentHintStage}/3)`}
                      </span>
                    </button>
                  </div>

                  {/* Public Test Cases Preview */}
                  <div className="space-y-2.5 pt-3 border-t border-[#e6e8ec]">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-medium text-[#0f2f63]/65">
                        Contoh Public Test Case (Sampel Terbuka)
                      </h4>
                      <span className="text-xs text-[#0b6e97] font-medium">
                        + {hiddenTestCasesCount} Hidden Test Cases
                      </span>
                    </div>

                    <div className="space-y-2">
                      {publicTestCases.map((ptc, idx) => (
                        <div
                          key={ptc.id}
                          className="rounded-xl bg-white border border-[#e6e8ec] p-3 space-y-2 text-xs"
                        >
                          <div className="flex justify-between items-center text-[11px] font-semibold text-[#0f2f63]/70">
                            <span>Sampel Publik #{idx + 1}</span>
                            <span className="text-[#2563c9]">{ptc.category}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                            <div className="bg-[#f4f4f4] p-2 rounded-lg">
                              <span className="text-gray-500 block text-[10px] font-sans">stdin:</span>
                              <pre className="whitespace-pre-wrap">{ptc.input}</pre>
                            </div>
                            <div className="bg-[#eaf1fd] p-2 rounded-lg text-[#0b6e97]">
                              <span className="text-gray-500 block text-[10px] font-sans">stdout:</span>
                              <pre className="whitespace-pre-wrap font-bold">{ptc.expectedOutput}</pre>
                            </div>
                          </div>
                          <p className="text-[11px] text-[#0f2f63]/60 italic">{ptc.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Panel Kanan: Editor Kode (Atas) + Konsol Hasil (Bawah) */}
          <div
            className={`lg:col-span-7 flex flex-col min-h-[500px] lg:min-h-0 overflow-hidden ${
              mobileSection === 'editor' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {/* Panel Kanan Atas: Editor Kode */}
            <div className="flex flex-col flex-1 min-h-[260px] bg-[#081730] text-white overflow-hidden">
              {/* Responsive Toolbar Atas Editor */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 px-3 sm:px-4 py-2 border-b border-white/10 bg-[#0a1d3b] shrink-0">
                <div className="flex items-center gap-1.5 text-xs font-mono text-[#8fb8f3] min-w-0 flex-wrap">
                  <Terminal className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">solusi_modul_{activeProblem.number}.py</span>

                  {/* Badge Submit Attempt (Resmi) */}
                  {currentSubmitAttempt > 0 && (
                    <span className="inline-flex items-center rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-sans font-semibold shrink-0">
                      Submit Attempt #{currentSubmitAttempt}
                    </span>
                  )}

                  {/* Badge Uji Sampel */}
                  {currentSampleAttempt > 0 && (
                    <span className="inline-flex items-center rounded-full bg-white/15 text-amber-200 border border-white/10 px-2 py-0.5 text-[10px] font-sans font-semibold shrink-0">
                      Uji Sampel #{currentSampleAttempt}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleOpenHint}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      currentHintStage > 0
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/35 hover:bg-amber-400/30'
                        : 'bg-white/10 text-white/90 border border-white/15 hover:bg-white/20'
                    }`}
                    title="Buka petunjuk bertingkat untuk modul ini"
                  >
                    <Lightbulb className="h-3 w-3 text-amber-300 shrink-0" />
                    <span>
                      {currentHintStage === 0
                        ? 'Petunjuk (1/3)'
                        : `Hint (${currentHintStage}/3)`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetCode}
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-xs text-white/80 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                    title="Reset kode ke kondisi awal"
                  >
                    <RotateCcw className="h-3 w-3 shrink-0" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                </div>
              </div>

              {/* Code Editor Area */}
              <div className="relative flex-1 flex min-h-0 overflow-hidden">
                <div
                  ref={gutterRef}
                  aria-hidden="true"
                  className="w-10 sm:w-12 shrink-0 select-none overflow-hidden bg-[#061226] border-r border-white/10 py-3 pr-2 sm:pr-3 text-right font-mono text-xs leading-6 text-white/35 tabular-nums"
                >
                  {Array.from({ length: lineCount }, (_, idx) => (
                    <div key={idx + 1}>{idx + 1}</div>
                  ))}
                </div>

                <textarea
                  id="python-code-editor"
                  ref={textareaRef}
                  value={currentCode}
                  onChange={(e) => handleCodeChange(e.target.value)}
                  onKeyDown={handleEditorKeyDown}
                  onScroll={handleEditorScroll}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoComplete="off"
                  autoCorrect="off"
                  className="flex-1 w-full h-full resize-none bg-[#081730] text-[#eef4ff] font-mono text-xs sm:text-[13px] leading-6 p-3 sm:p-3.5 focus:outline-none caret-[#5790e6]"
                />
              </div>
            </div>

            {/* Panel Kanan Bawah: Konsol Hasil & Umpan Balik */}
            <div className="flex flex-col h-[48%] min-h-[250px] border-t border-[#e6e8ec] bg-white overflow-hidden">
              {/* Toolbar Aksi Bawah: Grid 2 Kolom Responsif pada Layar Sempit (< sm) */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 px-3 sm:px-4 py-2.5 bg-[#f4f4f4] border-b border-[#e6e8ec] shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#0f2f63]">
                    Konsol Evaluasi
                  </span>
                  <span className="text-[10px] text-gray-500 font-mono">
                    CPython 3.11 WASM
                  </span>
                </div>

                {/* Grid 2 Kolom Penuh pada layar < 640px */}
                <div className="grid grid-cols-2 gap-2 w-full sm:flex sm:items-center sm:gap-2 sm:w-auto">
                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => runEvaluation('sample')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#0f2f63]/25 bg-white px-3 py-2 text-xs font-medium text-[#0f2f63] hover:border-[#2563c9] hover:text-[#2563c9] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 shrink-0" />
                    <span>Jalankan Sampel</span>
                  </button>

                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => runEvaluation('submit')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563c9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1d52ad] disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5 shrink-0" />
                    <span>Submit &amp; Nilai</span>
                  </button>
                </div>
              </div>

              {/* Console Output Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
                {!currentResult ? (
                  <div className="h-full min-h-[140px] flex flex-col items-center justify-center text-center px-4 py-6 text-[#0f2f63]/55 space-y-1.5">
                    <Terminal className="h-6 w-6 text-[#5790e6]" />
                    <p className="text-xs sm:text-sm font-medium text-[#0f2f63]/80">
                      Belum ada eksekusi untuk Modul {activeProblem.number}
                    </p>
                    <p className="text-[11px] sm:text-xs max-w-md">
                      Klik <strong>Jalankan Sampel</strong> untuk menguji Public Test Case atau{' '}
                      <strong>Submit &amp; Nilai</strong> untuk menilai seluruh kasus uji dan mencatat skor resmi Anda.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Verdict Banner */}
                    {(() => {
                      const theme = getVerdictTheme(currentResult.verdict);
                      return (
                        <div className={`rounded-xl border p-3 sm:p-3.5 space-y-2 ${theme.container}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {theme.icon}
                              <span
                                className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-bold ${theme.label}`}
                              >
                                {currentResult.verdict}
                              </span>
                              <span className="text-xs font-semibold opacity-90">
                                {currentResult.mode === 'sample'
                                  ? 'Uji Sampel Publik'
                                  : 'Penilaian Resmi (Semua Test Cases)'}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                              <span className="font-bold">
                                Skor: {currentResult.score}/100
                              </span>
                              <span className="inline-flex items-center gap-1 opacity-75">
                                <Clock className="h-3.5 w-3.5" />
                                {currentResult.executionTimeMs} ms
                              </span>
                            </div>
                          </div>

                          <p className="text-xs sm:text-sm leading-relaxed">
                            {currentResult.diagnosis}
                          </p>
                        </div>
                      );
                    })()}

                    {/* Test Results List */}
                    <div className="space-y-2">
                      {currentResult.testResults.map((tr) => (
                        <div
                          key={tr.testCaseId}
                          className="rounded-xl border border-[#e6e8ec] bg-[#f4f4f4]/60 p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-semibold text-[#0f2f63]">
                              {tr.passed ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                              ) : (
                                <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                              )}
                              <span>
                                Kasus Uji #{tr.testCaseId} {tr.isPublic ? '(Publik)' : '(Hidden)'}
                              </span>
                              {!tr.isPublic && (
                                <Lock className="h-3 w-3 text-gray-400 shrink-0" />
                              )}
                              <span className="inline-flex rounded-full bg-white px-2 py-0.5 text-[10px] font-normal border border-gray-200 text-gray-600">
                                {tr.category}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 font-mono text-xs">
                              <span
                                className={
                                  tr.passed
                                    ? 'text-emerald-700 font-bold'
                                    : 'text-rose-700 font-bold'
                                }
                              >
                                {tr.passed ? 'LOLOS' : tr.status}
                              </span>
                              <span className="text-gray-400 text-[11px]">
                                {tr.executionTimeMs}ms
                              </span>
                            </div>
                          </div>

                          {tr.isPublic ? (
                            /* Tampilan Detail Kasus Uji Publik */
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px] pt-1">
                              <div className="rounded-lg bg-white border border-[#e6e8ec] p-2">
                                <p className="text-gray-500 mb-1 font-sans text-[10px] font-semibold">
                                  Input (stdin)
                                </p>
                                <pre className="whitespace-pre-wrap text-[#0f2f63]">{tr.input}</pre>
                              </div>
                              <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-2 text-emerald-800">
                                <p className="mb-1 font-sans text-[10px] font-semibold">
                                  Output Diharapkan
                                </p>
                                <pre className="whitespace-pre-wrap font-bold">{tr.expectedOutput}</pre>
                              </div>
                              <div
                                className={`rounded-lg p-2 border ${
                                  tr.passed
                                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                                    : 'bg-rose-50 border-rose-300 text-rose-800'
                                }`}
                              >
                                <p className="mb-1 font-sans text-[10px] font-semibold">
                                  Output Aktual Anda
                                </p>
                                <pre className="whitespace-pre-wrap font-bold">
                                  {tr.actualOutput || (tr.errorMessage ?? '(Output kosong)')}
                                </pre>
                              </div>
                            </div>
                          ) : (
                            /* Tampilan Kasus Uji Tersembunyi (Steril dari Bocoran Input/Output) */
                            <div className="pt-1">
                              {tr.passed ? (
                                <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 font-medium">
                                  ✓ Kasus uji tersembunyi ({tr.category}) berhasil diselesaikan dengan benar.
                                </div>
                              ) : (
                                <div className="text-xs bg-amber-50/80 border border-amber-300 rounded-lg p-3 space-y-1 text-amber-950">
                                  <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                                    <Lightbulb className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                                    <span>Umpan Balik Logika Kasus Tersembunyi:</span>
                                  </div>
                                  <p className="leading-relaxed">
                                    {tr.errorMessage}
                                  </p>
                                  <p className="text-[10px] text-amber-800/60 italic">
                                    *Nilai input dan expected output dirahasiakan untuk melatih ketelitian logika pemecahan masalah Anda.
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Bantuan Bertingkat (Guided Hints) */}
        {isHintPanelOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="hint-modal-title"
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 animate-overlay-fade"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsHintPanelOpen(false);
            }}
          >
            <div className="animate-modal-enter w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-amber-200 overflow-hidden flex flex-col">
              <div className="bg-amber-500 text-white px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5" />
                  <h3 id="hint-modal-title" className="font-bold text-base">
                    Petunjuk Bertingkat · Modul {activeProblem.number}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHintPanelOpen(false)}
                  className="rounded-lg p-1 text-white hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Tabs 3 Tahap */}
              <div className="flex border-b border-gray-200 bg-gray-50">
                {([1, 2, 3] as const).map((stage) => {
                  const isUnlocked = currentHintStage >= stage;
                  const isActive = activeHintTab === stage;
                  return (
                    <button
                      key={stage}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => setActiveHintTab(stage)}
                      className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-amber-600 text-amber-700 bg-white'
                          : isUnlocked
                          ? 'border-transparent text-gray-600 hover:text-gray-900'
                          : 'border-transparent text-gray-400 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      {!isUnlocked && <Lock className="h-3 w-3 shrink-0" />}
                      <span>Tahap {stage}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-5 space-y-4 text-xs sm:text-sm text-gray-800 leading-relaxed">
                {activeHintTab === 1 && (
                  <div className="space-y-2">
                    <span className="font-bold text-amber-900 block text-xs uppercase tracking-wide">
                      Tahap 1: Konsep Logika Solusi
                    </span>
                    <p>{activeProblem.hints.tahap1}</p>
                  </div>
                )}

                {activeHintTab === 2 && (
                  <div className="space-y-2">
                    <span className="font-bold text-amber-900 block text-xs uppercase tracking-wide">
                      Tahap 2: Struktur Sintaksis &amp; Kata Kunci
                    </span>
                    <p>{activeProblem.hints.tahap2}</p>
                  </div>
                )}

                {activeHintTab === 3 && (
                  <div className="space-y-2">
                    <span className="font-bold text-amber-900 block text-xs uppercase tracking-wide">
                      Tahap 3: Alur Pemrosesan Input &amp; Output
                    </span>
                    <p>{activeProblem.hints.tahap3}</p>
                  </div>
                )}

                {currentHintStage < 3 && activeHintTab === currentHintStage && (
                  <div className="pt-2 border-t border-gray-100 flex justify-end">
                    <button
                      type="button"
                      onClick={handleUnlockNextHint}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-amber-700 transition-colors shadow-xs cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Buka Tahap {currentHintStage + 1}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
